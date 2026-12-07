"""Generate aligned lighting and surface coverage from the kitchen scene."""
import bpy

CABINET = ("Costado de caja", "Base o techo de caja", "Frente de cajón", "Frente liso bajo",
           "Zócalo retranqueado", "Puerta lisa de alto", "Hoja blanca de lavavajillas",
           "Montante marco blanco", "Travesaño marco blanco", "Armario alto sobre frigorífico",
           "Cornisa sobre frigorífico", "Ajuste contra techo", "Baldas abiertas en testero",
           "Estante lateral de vitrina", "Cornisa de vitrina")
JOINERY = ("Cerco de madera ventana", "Dintel o alféizar", "Montante ventana", "Travesaño ventana",
           "Lama de contraventana", "Bastidor de contraventana", "Larguero de hoja",
           "Zócalo de puerta", "Cuarterón de madera", "Travesaño de hoja", "Montante de hoja",
           "Jamba de acceso", "Tapajuntas de acceso", "Dintel de carpintería", "Hojas alistadas")


def prepare(scene, kind):
    palette = {}

    def material(rgb, flat):
        key = (rgb, flat)
        if key in palette:
            return palette[key]
        m = bpy.data.materials.new(str(key))
        m.use_nodes = True
        nodes = m.node_tree.nodes
        shader = nodes.new("ShaderNodeEmission" if flat else "ShaderNodeBsdfDiffuse")
        shader.inputs["Color"].default_value = (*rgb, 1)
        m.node_tree.links.new(shader.outputs[0], nodes.get("Material Output").inputs["Surface"])
        palette[key] = m
        return m

    flat = kind != "light"
    for obj in scene.objects:
        if obj.hide_render or obj.type not in {"MESH", "CURVE"}:
            continue
        name = obj.name
        # Lighting needs a continuous wall. Coverage includes the actual tile
        # face as well as its backing so silhouettes register with the base image.
        if not flat and name.startswith(("TERRA TA003", "Revestimiento TA030")):
            obj.hide_render = True
            continue
        floor = name.startswith(("Placa bajo cerámica","TERRA TA003"))
        wall = name.startswith(("Pared de obra", "Dintel de obra", "Revestimiento TA030"))
        ceiling = name.startswith("Techo continuo")
        wood = name.startswith(JOINERY)
        cabinet = name.startswith(CABINET)
        glass = name.startswith("Paño de vidrio")
        if flat:
            if kind == "surfaces":
                rgb = (float(floor), float(wall), float(ceiling))
            elif kind == "backsplash":
                rgb = (float(name.startswith("Salpicadero ·")),) * 3
            else:
                rgb = ((1 if obj.matrix_world.translation.z < 1.15 else 0.5) if cabinet else 0,
                       float(wood), float(glass))
            target = material(rgb, True)
        elif floor or wall:
            target = material((0.5, 0.5, 0.5), False)
        elif wood or ceiling:
            target = material((0.88, 0.88, 0.88), False)
        elif glass:
            target = bpy.data.materials["Cristal claro de la casa"]
        else:
            continue
        for slot in obj.material_slots:
            slot.material = target

    if flat:
        # These renders encode pixel coverage. Two samples produce only
        # 0%, 50%, or 100% at a silhouette, visible as speckles when zoomed.
        scene.cycles.samples = max(128, scene.cycles.samples)
        scene.cycles.use_adaptive_sampling = False
        scene.world.color = (0, 0, 0)
        if scene.world.use_nodes:
            scene.world.node_tree.nodes.get("Background").inputs["Strength"].default_value = 0
        scene.view_settings.view_transform = "Raw"
        scene.view_settings.look = "None"
        scene.view_settings.exposure = 0
        scene.cycles.use_denoising = False
        scene.cycles.max_bounces = 0
        scene.render.dither_intensity = 0
        scene.render.image_settings.file_format = "PNG"
