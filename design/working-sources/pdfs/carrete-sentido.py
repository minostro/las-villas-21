from pathlib import Path
import math
import re
import xml.etree.ElementTree as ET
from PIL import Image, ImageOps, ImageDraw, ImageFont

p=Path('tmp/pdfs')
dest=Path('outputs/Estrella_y_carrete_TERRA.png')
codes=['7A','8B','6B','1A','T3','10B','T2']
textures={}
for code in codes:
    f=p/('paleta-B-'+code+'.webp')
    if not f.exists(): f=p/('terra-'+code+'.webp')
    textures[code]=Image.open(f).convert('RGB')

def curve(ax,ay,bx,by,cx,cy,dx,dy):
    result=[]
    for i in range(1,21):
        t=i/20;v=1-t
        result.append((v**3*ax+3*v*v*t*bx+3*v*t*t*cx+t**3*dx,v**3*ay+3*v*v*t*by+3*v*t*t*cy+t**3*dy))
    return result

def polygons(name):
    result=[]
    for path in ET.parse(p/name).getroot().findall('.//{*}path'):
        tok=re.findall(r'[MLHVCSZmlhvcsz]|[-+]?(?:\d*\.\d+|\d+)(?:[eE][-+]?\d+)?',path.attrib['d'])
        idx=0;x=y=0.;last='';coords=[]
        while idx<len(tok):
            if tok[idx].isalpha():cmd=tok[idx];idx+=1
            if cmd.lower()=='z':break
            n={'m':2,'l':2,'h':1,'v':1,'c':6}[cmd.lower()]
            vs=list(map(float,tok[idx:idx+n]));idx+=n
            rx,ry=(x,y) if cmd.islower() else (0,0)
            if cmd.lower()=='c':
                points=curve(x,y,rx+vs[0],ry+vs[1],rx+vs[2],ry+vs[3],rx+vs[4],ry+vs[5])
                coords.extend(points);x,y=points[-1]
            else:
                if cmd.lower() in ('m','l'):x=rx+vs[0];y=ry+vs[1]
                elif cmd.lower()=='h':x=rx+vs[0]
                else:y=ry+vs[0]
                coords.append((x,y))
                if cmd=='m':cmd='l'
                if cmd=='M':cmd='L'
        xmid=(min(q[0] for q in coords)+max(q[0] for q in coords))/2
        ymid=(min(q[1] for q in coords)+max(q[1] for q in coords))/2
        result.append([(x-xmid,y-ymid) for x,y in coords])
    return result

star,cross=polygons('star-plan.svg')
spool=polygons('spool-plan.svg')[0]
def span(shape,axis):return max(v[axis] for v in shape)-min(v[axis] for v in shape)
# Use the star's long dimension and the spool's long dimension as scale anchors.
def scale(shape,m):return [(x*m,y*m) for x,y in shape]
star_scale=21/span(star,1)
spool_scale=25/span(spool,1)
normalized={'star':scale(star,star_scale),'cross':scale(cross,star_scale),'spool':scale(spool,spool_scale)}
normalized['rotated']=[(-y,x) for x,y in normalized['spool']]
# Rectilinear repeat pitches measured on the manufacturer's drawing:
# star/cross share the outer square of the cross, spool corners sit on a square lattice.
star_pitch=span(cross,0)*star_scale
spool_pitch=(abs(spool[0][0]-spool[len(spool)//2][0]) if False else 42.60)*spool_scale
# At angled vertices the extrusion of a narrow sand-colored joint is viewed in plan.
pixels_cm=5.1;ss=2;unit=pixels_cm*ss
masks={}
for key,points in normalized.items():
    xmin=min(x for x,y in points); xmax=max(x for x,y in points)
    ymin=min(y for x,y in points); ymax=max(y for x,y in points)
    w=math.ceil((xmax-xmin)*unit)+5; h=math.ceil((ymax-ymin)*unit)+5
    mask=Image.new('L',(w,h))
    verts=[(w/2+x*unit*.983,h/2+y*unit*.983) for x,y in points]
    ImageDraw.Draw(mask).polygon(verts,fill=255)
    masks[key]=mask

def sample(code,n,w,h):
    im=textures[code];sw,sh=im.size
    sx=.055+(n%2)*.5;sy=.055+((n//2)%2)*.5
    region=im.crop((round(sx*sw),round(sy*sh),round((sx+.38)*sw),round((sy+.38)*sh)))
    return ImageOps.fit(region.rotate(90*(n%4)),(w,h),method=Image.Resampling.LANCZOS)
import json
catalog=(p/'terra-ta021-9a.html').read_text().replace('\\"','"')
schemes=[('A','7A','10B'),('B','8B','10B'),('C','6B','10B'),
         ('D','7A','T2'),('E','7A','1A'),('F','T3','1A')]
for color in {code for _,a,b in schemes for code in (a,b)}:
    record=re.search('"TA021\\|'+color+r'":(\{[^}]+\})',catalog)
    assert record and '25×17' in json.loads(record[1])['name'],color
w,h=500,333
def layout(vertical,horizontal):
    b=Image.new('RGB',(w*ss,h*ss),'#ad9580')
    step=spool_pitch*unit
    for j in range(-1,int(h*ss/step)+3):
        for i in range(-1,int(w*ss/step)+3):
            is_vertical=(i+j)%2==0
            name='spool' if is_vertical else 'rotated'
            code=vertical if is_vertical else horizontal
            mask=masks[name];mw,mh=mask.size
            patch=sample(code,(i*17+j*31+i*j*3)%17,mw,mh)
            b.paste(patch,(round((i+.34)*step-mw/2),round((j+.48)*step-mh/2)),mask)
    return b.resize((w,h),Image.Resampling.LANCZOS)
def font(size,b=False):
    return ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial'+(' Bold' if b else '')+'.ttf',size)
w,h=375,295
gap=18; margin=34; group_w=2*w+gap
canvas_w=margin*2+2*group_w+34
bg='#f8f7f3';ink='#30342f';sub='#505650'
canvas=Image.new('RGB',(canvas_w,1400),bg)
d=ImageDraw.Draw(canvas)
d.text((margin,22),'El carrete en los dos sentidos',font=font(46,True),fill=ink)
d.text((margin,86),'TERRA TA021 · 25 × 17 cm · Cara B rústica',font=font(24),fill=sub)
d.text((margin,126),'La puerta queda hacia el borde superior de todos los planos.',font=font(24),fill=sub)
panels={}
for i,(letter,first,second) in enumerate(schemes):
    column=i%2; row=i//2
    x=margin+column*(group_w+34);y=194+row*388
    d.text((x,y),f'{letter}  ·  {first} + {second}',font=font(30,True),fill=ink)
    for k,(a,b,heading) in enumerate(((first,second,'Original'),(second,first,'Invertido'))):
        x1=x+k*(w+gap)
        d.text((x1,y+46),f'{heading} · {a} hacia la puerta',font=font(21),fill=sub)
        patch=layout(a,b)
        canvas.paste(patch,(x1,y+81))
        panels[letter,k]=patch
d.text((margin,1360),'Despiece con fotografías de TERRA. Las juntas son orientativas.',font=font(20),fill=sub)
dst=Path('outputs/Carrete_TERRA_original_e_invertido.png');canvas.save(dst,optimize=True)
thumb=canvas.copy();thumb.thumbnail((850,745));thumb.save(p/'revision-carrete-sentido.jpg',quality=92)
w,h=722,426
guid=Image.new('RGB',(2*w+8,h),'white')
guid.paste(layout('7A','10B'),(0,0));guid.paste(layout('10B','7A'),(w+8,0));guid.save(p/'carrete-A-sentido-guia.png',optimize=True)
print(dst.absolute(),dst.stat().st_size)
