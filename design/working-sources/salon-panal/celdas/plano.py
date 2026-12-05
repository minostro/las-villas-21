from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import math
d=Path('tmp/salon-panal/celdas');s=Path('tmp/pdfs')
tex=[Image.open(s/'terra-2B.webp').convert('RGB'),Image.open(s/'paleta-B-10B.webp').convert('RGB')]
sq3=math.sqrt(3);R=64;W,H=1000,540
pl=Image.new('RGB',(W,H),'#b59a83')
neighbours=((1,0),(0,1),(-1,1),(-1,0),(0,-1),(1,-1))
def accent(q,r):return (q-r)%3==0
for r in range(-4,7):
 for q in range(-9,11):
  if accent(q,r):assert all(not accent(q+dq,r+dr) for dq,dr in neighbours)
  cx=W/2+sq3*R*(q+r/2);cy=H/2+1.5*R*r
  if not (-R<cx<W+R and -R<cy<H+R):continue
  index=int(accent(q,r));n=(53*q+31*r+q*r*13)%16
  x=(23 if n%2 else 218)+(n%5);y=(22 if (n//2)%2 else 218)+n%9
  patch=tex[index].crop((x,y,x+143,y+143)).rotate(90*(n%4)).resize((132,132),Image.Resampling.LANCZOS)
  mask=Image.new('L',(132,132));pts=[(66+(R-.95)*math.cos(math.radians(30+60*j)),66+(R-.95)*math.sin(math.radians(30+60*j))) for j in range(6)]
  ImageDraw.Draw(mask).polygon(pts,fill=255)
  pl.paste(patch,(round(cx-66),round(cy-66)),mask)
pl.save(d/'patron.jpg',quality=96)
pl.thumbnail((510,340));pl.save(d/'mini.jpg')
