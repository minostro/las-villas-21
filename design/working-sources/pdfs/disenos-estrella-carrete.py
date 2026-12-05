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
def center_star(i,j):return (i-1)%4==0 and (j-1)%4==0
def choice(design,i,j):
    straight=(i+j)%2==0
    if design=='A':
        if not straight:return 'cross','10B'
        return 'star',('7A' if (i%2==0) else '8B')
    if design=='B':
        if straight:return 'star',('T2' if center_star(i,j) else '1A')
        dark=any(center_star(i+di,j+dj) for di,dj in [(0,1),(0,-1),(1,0),(-1,0)])
        return 'cross',('6B' if dark else '7A')
    shape='spool' if straight else 'rotated'
    if design=='C':
        if not straight:return shape,'10B'
        return shape,('7A' if (i%2==0) else '8B')
    # A two-piece accent repeats once in a four-by-four field, shifting two columns every repeat row.
    k=(i-2*(j//3))%4
    if j%3==1 and k in (1,2):return shape,('6B' if k==1 else 'T3')
    return shape,('8B' if (i+2*j)%3==0 else '7A')
def field(design,w=748,h=358):
    background=Image.new('RGB',(w*ss,h*ss),'#ad9580')
    step=(star_pitch if design in 'AB' else spool_pitch)*unit
    dx=step*.44;dy=step*.50
    for j in range(-1,int(h*ss/step)+3):
        for i in range(-1,int(w*ss/step)+3):
            shape,code=choice(design,i,j);mask=masks[shape];mw,mh=mask.size
            n=(i*17+j*31+i*j*3)%17
            pigment=sample(code,n,mw,mh)
            background.paste(pigment,(round(dx+i*step-mw/2),round(dy+j*step-mh/2)),mask)
    return background.resize((w,h),Image.Resampling.LANCZOS)

def fo(n,b=False):
    return ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial'+(' Bold' if b else '')+'.ttf',n)
cols=[42,842]; W,H=1632,1378
sheet=Image.new('RGB',(W,H),'#f8f7f3');d=ImageDraw.Draw(sheet)
ink='#33352f';sub='#5e6057'
d.text((42,33),'Estrella con cruz y carrete',font=fo(49,True),fill=ink)
d.text((44,99),'TERRA · Cara B rústica · Muestras fotográficas del fabricante',font=fo(24),fill=sub)
for k,code in enumerate(codes):
    x=44+k*217
    sheet.paste(sample(code,0,66,46),(x,157))
    d.text((x+77,165),code,font=fo(24,True),fill=ink)
d.line((42,230,W-42,230),fill='#cbc9c2',width=2)
titles={'A':'A   Estrellas de terracota','B':'B   Estrella clara entre cuatro cruces','C':'C   Carretes en dos direcciones','D':'D   Parejas oscuras sobre barro rojizo'}
details={'A':'Estrellas 7A y 8B · cruces 10B','B':'Estrellas 1A y T2 · cruces 7A y 6B','C':'Verticales 7A y 8B · horizontales 10B','D':'Fondo 7A y 8B · parejas 6B y T3'}
series=[('TA027  /  Estrella de 21 × 21 cm y cruz de 15 × 15 cm','AB'),('TA021  /  Carrete de 25 × 17 cm','CD')]
for row,(heading,letters) in enumerate(series):
    base=250+535*row
    d.text((43,base),heading,font=fo(24,True),fill=sub)
    for k,letter in enumerate(letters):
        x=cols[k];y=base+51
        d.text((x,y),titles[letter],font=fo(29,True),fill=ink)
        d.text((x,y+43),details[letter],font=fo(22),fill=sub)
        patch=field(letter);sheet.paste(patch,(x,y+88))
        patch.save(p/('terra-patron-'+letter+'.png'))
    d.line((42,base+511,W-42,base+511),fill='#d4d0c8',width=1)
d.text((43,1330),'Despieces a la misma escala relativa. Junta orientativa. Los repartos de color son propuestas para tu terraza.',font=fo(20),fill=sub)
sheet.save(dest,optimize=True)
thumb=sheet.copy();thumb.thumbnail((900,800));thumb.save(p/'estrella-carrete-control.jpg',quality=90)
print(dest.absolute(),dest.stat().st_size)
