"""Bake the catalogue floor and wall materials and their perspective grout masks."""
import json

import numpy as np
from PIL import Image, ImageFilter

from angulos.geometry import ENTRADA, OPUESTO
from layouts import checker_coverage, sample_bilinear, floor_coordinates, floor_light, projection, wall_coordinates, wall_coverage
from render import (HERE, MASTER, SOURCE_SPLIT, STUDIES, TILES, cooking_floor_mask,
                    cooking_wall_mask, flow_textures, palette_samples, ramp, save_bundle)
from render_angles import floor_geometry, layer, outline

FORMATS = json.loads((HERE / "formas.js").read_text().split(" = ", 1)[1].rstrip(";\n"))
PITCHES = json.loads((HERE / "formas/repeticiones.json").read_text())


def wall_planes(photo, rgb, geo):
    if geo is None:
        mask = wall_coverage(cooking_wall_mask(rgb, photo.size)[:SOURCE_SPLIT])
        u, v = wall_coordinates(mask.shape)
        yield mask, u*5, v*5
        return
    smooth = np.asarray(photo.filter(ImageFilter.MedianFilter(7)), dtype="float32")
    r, _, b = smooth.transpose(2, 0, 1)
    pigment = ramp((r-b)/np.maximum(r,1), .16, .26)
    y, x = np.indices(rgb.shape[:2], dtype="float32")
    for path, points in geo["wall"]:
        mask = outline(photo.size, [path], geo["wall_holes"]) * pigment
        u, v = projection(points, x, y)
        yield mask, u*5, v*5


def wall_geometry(photo, rgb, geo):
    # Assign coordinates per photographed wall so the return turns the corner.
    planes = list(wall_planes(photo, rgb, geo))
    mask = np.maximum.reduce([p[0] for p in planes])
    x0,y0,x1,y1 = Image.fromarray(np.uint8(mask*255)).getbbox()
    region = np.s_[y0:y1,x0:x1]
    u,v = [np.zeros((y1-y0,x1-x0), dtype="float32") for _ in range(2)]
    for coverage, across, down in planes:
        inside = coverage[region] > 0
        u[inside],v[inside] = across[region][inside],down[region][inside]
    mask = mask[region]
    # Preserve the actual TA030 1A tone and kitchen lighting for comparisons.
    # A normalized blur removes the original joints without sampling cabinetry.
    blur = ImageFilter.GaussianBlur(8)
    base = rgb[region]
    support = np.asarray(Image.fromarray(np.uint8(mask*255)).filter(blur), dtype="float32")/255
    weighted = np.asarray(Image.fromarray(np.uint8(base*mask[:,:,None])).filter(blur),dtype="float32")
    sampled = np.median(base[mask>.95],axis=0)
    light = np.where(support[:,:,None]>.09,weighted/np.maximum(support[:,:,None],.01),sampled)
    return mask,light/[184,162,140],(u,v),(x0,y0)


def geometry(view):
    if view == "coccion":
        photo = Image.open(MASTER).convert("RGB")
        floor = cooking_floor_mask(photo.size)[SOURCE_SPLIT:]
        u,v = floor_coordinates(floor.shape,SOURCE_SPLIT)
        lighting = np.asarray(Image.open(STUDIES/"a-hexagono-blanco-neutro.png").convert("L"),
                              dtype="float32")[SOURCE_SPLIT:]
        yield "suelos",floor,floor_light(floor,lighting),(u*15,v*15),(0,SOURCE_SPLIT)
        geo = None
    else:
        geo = {"entrada": ENTRADA, "frente-opuesto": OPUESTO}[view]
        photo = Image.open(HERE/"angulos"/(view+".webp")).convert("RGB")
        _,mask,light,(u,v),offset = floor_geometry(photo,np.asarray(photo,dtype="float32"),geo)
        yield "suelos",mask,light,(u*15,v*15),offset
    yield "paredes", *wall_geometry(photo,np.asarray(photo,dtype="float32"),geo)


def materials(uv, samples, wall):
    # Use the same photographed clay and Flow samples as the original selector.
    u,v = (q/15 for q in uv)
    sheet = np.asarray(Image.open(HERE.parents[3]/"materials/terra/1A-ta018-official.webp")
                       .convert("L").resize((420,420)),dtype="float32")
    grain = sample_bilinear(sheet,144+(u%1)*40,70+(v%1)*48)
    grain = np.clip(grain/np.median(grain),.92,1.08)
    grain *= 1 + .014*np.sin(13*u+4*v)*np.sin(2.2*v-u)
    base = np.array([184,162,140] if wall else [175,147,124])
    for code in TILES:
        if code.endswith("F"):
            continue
        target = samples[code]*base/samples["1A"]
        if not wall and code in ("T2","7A"):
            target = [221,197,182] if code=="T2" else [161,99,75]
        yield code,grain[:,:,None]*target
    for code,field in flow_textures((u,v),samples).items():
        yield code,field*(base/[175,147,124])


def grout_mask(image, uv, pitch, bond, mask):
    u,v = uv
    w,h = pitch
    if bond in ("horizontal","trabada"):
        u,v=v,u
        if bond == "trabada":
            v = v+h*.5*(np.floor(u/w)%2)
    # Some joints occupy less than one screen pixel at the back of the room.
    # Average the pixel footprint so shallow arcs remain continuous.
    du_y, du_x = np.gradient(u)
    dv_y, dv_x = np.gradient(v)
    inside = mask > 0
    u,v,du_y,du_x,dv_y,dv_x = (field[inside] for field in (u,v,du_y,du_x,dv_y,dv_x))
    height, width = image.shape
    alpha = np.zeros_like(u, dtype="float32")
    for dx in (-.375,-.125,.125,.375):
        for dy in (-.375,-.125,.125,.375):
            x = ((u+dx*du_x+dy*du_y)/w % 1)*width
            y = ((v+dx*dv_x+dy*dv_y)/h % 1)*height
            ix,iy = x.astype(int)%width,y.astype(int)%height
            jx,jy = (ix+1)%width,(iy+1)%height
            fx,fy = x-np.floor(x),y-np.floor(y)
            alpha += ((image[iy,ix]*(1-fx)+image[iy,jx]*fx)*(1-fy)
                      +(image[jy,ix]*(1-fx)+image[jy,jx]*fx)*fy)
    result = np.zeros_like(mask)
    result[inside] = alpha/16
    return result


def bake(view, surface, mask, light, uv, offset, samples, prefix=None):
    wall = surface=="paredes"
    open_floor = surface=="sin-mesa"
    prefix = prefix or surface+"/"+view+"-"
    (HERE/"catalogo"/surface).mkdir(exist_ok=True)
    colors = {code:layer(field*light,mask,offset) for code,field in materials(uv,samples,wall)}
    save_bundle(prefix+"material",colors)
    if not wall:
        for ref in (("TA002","TA003","TA004") if open_floor else ("TA002","TA004")):
            size = PITCHES[ref][0]
            second = checker_coverage(uv[0]/size,uv[1]/size)
            keep = next(f["colors"] for f in FORMATS if f["ref"]==ref)
            save_bundle(prefix+ref.lower()+"-b",{code:layer(field*light,mask*second,offset)
                         for code,field in materials(uv,samples,wall) if code in keep})
    joints = {}
    grout = (light*[184,162,140]*.54+[108,102,94]) if wall else light*[148,131,112]
    for form in FORMATS:
        ref=form["ref"]
        if (wall and ref=="TA030") or (surface=="suelos" and ref in ("TA003","TA018")):
            continue
        texture=np.asarray(Image.open(HERE/"formas"/(ref+".png")),dtype="float32")/255
        bonds = ("vertical","horizontal","trabada") if wall and form["group"]=="Rectangulares" else ("",)
        for bond in bonds:
            alpha=grout_mask(texture,uv,PITCHES[ref],bond,mask)*mask
            key="-".join(filter(None,[form["id"],bond]))
            joints[key]=layer(np.broadcast_to(grout,(*mask.shape,3)),alpha,offset)
    save_bundle(prefix+"juntas",joints)
    print(view,surface,len(colors),"materiales,",len(joints),"tramas",flush=True)


if __name__=="__main__":
    import sys
    for view in sys.argv[1:] or ("coccion","entrada","frente-opuesto"):
        for surface,*args in geometry(view):
            bake(view,surface,*args,palette_samples())
