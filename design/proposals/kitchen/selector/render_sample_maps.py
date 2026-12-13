"""Register the shared TERRA material to the three furniture-free kitchen photographs."""
from base64 import b64encode
from io import BytesIO

import numpy as np
from PIL import Image, ImageFilter

from layouts import floor_coordinates, projection
from render import HERE, SOURCE_SPLIT, save_bundle
from render_angles import outline
from render_formats import wall_planes
from render_table import SCENES, floor_exposure


def plane(mask, light, u, v):
    x0,y0,x1,y1 = Image.fromarray(np.uint8(mask*255)).getbbox()
    # Fit the existing calibrated UV field in cm to native image coordinates.
    y,x = np.nonzero(mask > .5)
    stride = max(1,len(x)//100)
    x,y = x[::stride],y[::stride]
    s,t = u[y,x],v[y,x]
    ones,zeros = np.ones(len(x)),np.zeros(len(x))
    rows = np.vstack((np.column_stack((x,y,ones,zeros,zeros,zeros,-x*s,-y*s)),
                      np.column_stack((zeros,zeros,zeros,x,y,ones,-x*t,-y*t))))
    transform = np.linalg.lstsq(rows,np.r_[s,t],rcond=None)[0]
    np.testing.assert_allclose(rows@transform,np.r_[s,t],atol=.003)
    region = np.s_[y0:y1,x0:x1]
    image = Image.fromarray(np.uint8(np.clip(light[region]*128,0,255)))
    image.putalpha(Image.fromarray(np.uint8(mask[region]*255)))
    buf = BytesIO()
    image.save(buf,format="WEBP",lossless=True)
    return dict(x=x0,y=y0,transform=transform.tolist(),image=b64encode(buf.getvalue()).decode())


def render(view,scene):
    original = Image.open(scene["original"]).convert("RGB")
    # Match the furniture-free image drawn by KitchenFinishes.picture().
    photo = original.copy()
    repair = Image.open(HERE/"angulos/sin-mesa"/(view+".webp"))
    photo.paste(repair,(0,photo.height-repair.height))
    floor = outline(photo.size,[scene["floor"]])
    y,x = np.indices(floor.shape,dtype="float32")
    if view=="coccion":
        u,v = floor_coordinates(floor.shape,0)
    else:
        u,v = projection(scene["geometry"]["floor_grid"],x,y)
    light = floor_exposure(photo,floor,view=="coccion")[:,:,0]
    maps = {"floor":[plane(floor,light,u*15,v*15)], "wall":[]}
    rgb = np.asarray(original,dtype="float32")
    planes = list(wall_planes(original,rgb,scene.get("geometry")))
    if view=="coccion":
        mask,u,v = planes[0]
        # wall_coordinates changes plane at the sink corner.
        planes = [(mask*(x[:SOURCE_SPLIT]<876),u,v),(mask*(x[:SOURCE_SPLIT]>=876),u,v)]
    else:
        patch = outline(photo.size,[scene["patch"]])
        planes = [(mask*(1-patch),u,v) for mask,u,v in planes]
        geo = scene["geometry"]
        infill = {"wall":[(scene["wall"],geo["wall"][scene["plane"]][1])],"wall_holes":[]}
        planes.extend(wall_planes(photo,np.asarray(photo,dtype="float32"),infill))
    gray = np.asarray(photo.convert("L"),dtype="float32")
    blur = ImageFilter.GaussianBlur(8)
    for mask,u,v in planes:
        def smooth(values):
            return np.asarray(Image.fromarray(np.uint8(values)).filter(blur),dtype="float32")
        support = smooth(mask*255)/255
        lit = smooth(gray[:mask.shape[0]]*mask)/np.maximum(support,1/255)
        maps["wall"].append(plane(mask,np.clip(lit/165,.45,1.3),u,v))
    save_bundle("muestras/"+view,maps)


if __name__=="__main__":
    (HERE/"catalogo/muestras").mkdir(exist_ok=True)
    for view,scene in SCENES.items():
        render(view,scene)
