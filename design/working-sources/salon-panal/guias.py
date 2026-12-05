from pathlib import Path
import math,random,json,re
from PIL import Image,ImageDraw,ImageFont,ImageOps,ImageStat
d=Path('tmp/salon-panal'); pdf=Path('tmp/pdfs')
schemes=[('A','7A','10B'),('B','8B','10B'),('C','6B','10B'),('D','7A','T2'),('E','2B','10B'),('F','2B','8B')]
def texture(code):
 f=pdf/('paleta-B-'+code+'.webp')
 if not f.exists(): f=pdf/('terra-'+code+'.webp')
 return Image.open(f).convert('RGB')
ww,hh=650,340
def grid(dominant,accent):
 rng=random.Random(3107)
 canvas=Image.new('RGB',(ww,hh),'#B5A08B')
 r=31; dy=r*math.sqrt(3); dx=1.5*r
 # Reproducible, irregular patches of one accent in every four broadly spread across the room.
 groups={}
 for i in range(-1,17):
  for j in range(-1,9):
   groups.setdefault((i//2,j//2),[]).append((i,j))
 marks={rng.choice(g) for g in groups.values()}
 for i in range(-1,17):
  for j in range(-1,9):
   code=accent if (i,j) in marks else dominant
   cx=round(i*dx);cy=round((j+(i%2)*.5)*dy)
   pts=[(cx+r*.978*math.cos(k*math.pi/3),cy+r*.978*math.sin(k*math.pi/3)) for k in range(6)]
   im=texture(code);idx=rng.choice([28,226])+rng.randint(0,8);jdx=rng.choice([28,226])+rng.randint(0,8)
   crop=im.crop((idx,jdx,idx+130,jdx+130)).resize((64,64),Image.Resampling.LANCZOS)
   x,y=cx-32,cy-32
   mask=Image.new('L',(64,64));ImageDraw.Draw(mask).polygon([(a-x,b-y) for a,b in pts],fill=255)
   canvas.paste(crop,(x,y),mask)
 return canvas
font=ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Bold.ttf',23)
for l,a,b in schemes:
 board=Image.new('RGB',(ww*2+14,hh+50),'#faf8f3')
 for i,(dom,accent) in enumerate([(a,b),(b,a)]):
  x=i*(ww+14)
  board.paste(grid(dom,accent),(x,50));ImageDraw.Draw(board).text((x+10,9),f'{l}   {dom}  75 %     {accent}  25 %',font=font,fill='#342f28')
 board.save(d/f'guia-{l}.jpg',quality=96)
print({code:'#'+''.join(f'{round(x):02x}' for x in ImageStat.Stat(texture(code).crop((120,120,280,280))).mean) for code in ['2B','7A','10B','6B','8B','T2']})
thumb=Image.new('RGB',(640,300),'white')
for i,(l,*_) in enumerate(schemes):
 im=Image.open(d/f'guia-{l}.jpg');im.thumbnail((316,95))
 thumb.paste(im,(320*(i%2),100*(i//2)))
thumb.save(d/'guia-preview.jpg')
