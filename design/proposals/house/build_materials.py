"""Bake house swatches and repeatable clay/grout maps from the kitchen's verified TERRA assets."""
from pathlib import Path
import json

import numpy as np
from PIL import Image, ImageFilter

HERE = Path(__file__).resolve().parent
KITCHEN = HERE.parent/"kitchen"/"selector"
SOURCE = HERE.parents[2]/"materials"/"terra"
OUT = HERE/"materials"


def build_clay(colors):
    tile = 192
    samples = KITCHEN / "muestras" / "fisicas"
    faces = [*colors, *(code+"-2" for code in colors if (samples/(code+"-2.webp")).is_file())]
    sheet = Image.new("RGB",(tile*6,tile*((len(faces)+5)//6)))
    for i,code in enumerate(faces):
        physical = samples/(code+".webp")
        if physical.is_file():
            with Image.open(physical) as face:
                sheet.paste(face.resize((tile,tile),Image.Resampling.LANCZOS),(i%6*tile,i//6*tile))
            continue
        flow = code.endswith("F")
        photo = Image.open(SOURCE/(code+"-ta003-official.webp" if flow else "terra-"+code+".webp")).convert("RGB")
        area = (.37,.37,.63,.63) if flow else (.06,.06,.45,.45)
        crop = photo.crop(tuple(round(v*(photo.width if j%2==0 else photo.height)) for j,v in enumerate(area)))
        grain = np.asarray(crop.resize((tile,tile),Image.Resampling.LANCZOS),dtype=float)
        chip = np.asarray(Image.open(KITCHEN/"muestras"/(code+".webp")).convert("RGB")).mean(axis=(0,1))
        grain = (grain-grain.mean(axis=(0,1)))*(.94 if flow else .77)+chip
        sheet.paste(Image.fromarray(np.uint8(np.clip(grain,0,255))),(i%6*tile,i//6*tile))
    sheet.save(OUT/"arcilla.webp",lossless=True,method=4)


def face_labels(grout):
    """Union adjoining runs, including across both edges of the repeating atlas."""
    face = grout < 40
    height,width = face.shape
    labels = np.zeros(face.shape,dtype=np.int32)
    parents = [0]
    def root(n):
        while parents[n]!=n:
            parents[n]=parents[parents[n]]
            n=parents[n]
        return n
    def join(a,b):
        if a and b: parents[root(a)]=root(b)
    for y,row in enumerate(face):
        ends = np.flatnonzero(np.diff(np.r_[False,row,False]))
        for x,right in zip(ends[::2],ends[1::2]):
            label = len(parents)
            parents.append(label)
            labels[y,x:right]=label
            if y:
                for prior in np.unique(labels[y-1,x:right]): join(label,prior)
        join(labels[y,0],labels[y,-1])
    for a,b in np.unique(np.stack((labels[0],labels[-1]),axis=1),axis=0):join(a,b)
    return np.array([root(i) for i in range(len(parents))])[labels]


def build_pattern(ref):
    grout = np.asarray(Image.open(KITCHEN/"formas"/(ref+".png")).convert("L"))
    h,w=grout.shape
    grout=np.tile(grout,(2,2))
    labels=face_labels(grout)
    # R: joint opacity. G: variation by complete tile. B: second-color mask.
    variation=np.full(grout.shape,128,dtype=np.uint8)
    second=np.zeros_like(grout)
    for label in np.unique(labels):
        if not label:continue
        ys,xs=np.where(labels==label)
        def centre(coords,period):
            angle=np.mean(np.exp(coords*(2j*np.pi/period)))
            return (np.angle(angle)/(2*np.pi)%1)*period
        x,y=centre(xs,2*w)/w,centre(ys,2*h)/h
        variation[ys,xs]=round(128+72*np.sin(x*14.1+y*18.7))
        if ref in ("TA021","TA022"):
            parity=round(x*2)+round(y*2)
        elif ref in ("TA018","TA019"):
            row=round(y*2)
            parity=round(x-(row%2)*.5)+row
        else:parity=int(x)+int(y)
        second[ys,xs]=255*(parity%2)
    # Extend colors through narrow antialiased boundary pixels under the grout.
    for field in [variation,second]:
        filled=np.asarray(Image.fromarray(field).filter(ImageFilter.MaxFilter(5)))
        field[labels==0]=filled[labels==0]
    Image.fromarray(np.dstack((grout,variation,second))).save(OUT/(ref+".png"),optimize=True)


if __name__=="__main__":
    forms=json.loads((KITCHEN/"formas.js").read_text().split(" = ",1)[1].rstrip(";\n"))
    OUT.mkdir(exist_ok=True)
    build_clay(forms[0]["colors"])
    for fmt in forms:build_pattern(fmt["ref"])
