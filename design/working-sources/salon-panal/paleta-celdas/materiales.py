from pathlib import Path
from PIL import Image,ImageDraw,ImageOps
from math import sqrt,sin,cos,radians
s=Path('tmp/pdfs');d=Path('tmp/salon-panal/paleta-celdas')
sets=[('A','7A','10B'),('B','8B','10B'),('C','6B','10B'),('D','7A','T2'),('E','2B','10B'),('F','2B','8B')]
def texture(code):
 p=s/f'paleta-B-{code}.webp'
 if not p.exists():p=s/f'terra-{code}.webp'
 return Image.open(p).convert('RGB')
for l,a,b in sets:
 tex=[texture(a),texture(b)];R=64;W,H=1000,540
 im=Image.new('RGB',(W,H),'#b59a83')
 for r in range(-4,7):
  for q in range(-9,11):
   cx=W/2+sqrt(3)*R*(q+r/2);cy=H/2+1.5*R*r
   if not (-R<cx<W+R and -R<cy<H+R):continue
   n=(53*q+31*r+q*r*13)%16
   x=(23 if n%2 else 218)+(n%5);y=(22 if (n//2)%2 else 218)+n%9
   patch=tex[int((q-r)%3==0)].crop((x,y,x+143,y+143)).rotate(90*(n%4)).resize((132,132),Image.Resampling.LANCZOS)
   mask=Image.new('L',(132,132))
   ImageDraw.Draw(mask).polygon([(66+(R-.95)*cos(radians(30+60*j)),66+(R-.95)*sin(radians(30+60*j))) for j in range(6)],fill=255)
   im.paste(patch,(round(cx-66),round(cy-66)),mask)
 im.save(d/f'plano-{l}.jpg',quality=96)
assert (d/'plano-E.jpg').read_bytes()==Path('tmp/salon-panal/celdas/patron.jpg').read_bytes()
out=Image.new('RGB',(600,339),'white')
for i,(l,*_) in enumerate(sets):
 im=Image.open(d/f'plano-{l}.jpg');im.thumbnail((198,150));out.paste(im,((i%3)*200,(i//3)*155))
out.save(d/'ver.jpg')
