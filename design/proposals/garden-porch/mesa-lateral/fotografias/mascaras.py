"""Recrear las máscaras de barro fotografiado. Coordenadas sobre una copia de 420 × 748.
Los marcos blancos, la celosía, el mobiliario y el raíl quedan fuera del revestimiento.
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = Path(__file__).resolve().parent
DOSSIER = HERE.parents[3] / "dossier-images/current"
# Los contornos interiores protegen respaldos, tableros y patas de madera
# que pueden adquirir el mismo matiz rojo que el barro a contraluz.
EXCLUDE = {
    ("actual","salon"): [[(88,341),(258,345),(253,514),(128,511)],[(0,345),(54,488),(0,477)]],
    ("lateral","salon"): [[(42,409),(196,412),(193,535),(76,539)]],
    ("madera","salon"): [
        [(115,340),(159,339),(168,386),(118,390)],[(14,366),(339,366),(382,424),(376,445),(4,442),(0,418)],
        [(7,415),(139,419),(143,524),(6,526)],[(204,417),(336,414),(337,524),(202,527)],
        [(4,424),(15,426),(13,591),(4,599)],[(131,430),(145,428),(146,594),(138,598)],
        [(194,424),(205,425),(204,594),(196,598)],[(331,427),(343,423),(341,601),(332,602)],
        [(362,432),(375,428),(375,573),(365,577)]],
    ("madera","jardin"): [
        [(19,475),(235,471),(266,447),(271,455),(260,491),(30,498)],
        [(26,485),(97,484),(104,541),(37,540)],[(120,488),(198,488),(200,550),(132,550)],
        [(28,499),(37,500),(34,591),(28,596)],[(93,505),(98,504),(103,594),(99,596)],
        [(123,503),(130,503),(137,609),(131,609)],[(194,506),(201,505),(202,609),(196,609)]],
}
for view,number in (("salon","01"),("jardin","02")):
    for layout in ("actual","lateral","madera","vacio"):
        file = DOSSIER / f"page-56-{number}.jpg" if layout=="actual" else HERE / f"{layout}-{view}.webp"
        with Image.open(file) as im:
            w,h=im.size
            rgb=np.asarray(im.convert("RGB"),dtype=np.float32)
        r,g,b=rgb.transpose(2,0,1)
        ramp=lambda a: np.clip(a,0,1)
        # Barro 7A en sombra y al sol. La madera y la lona son más amarillas o neutras.
        hue=(g-b)/np.maximum(r-b,1)
        satur=(r-b)/np.maximum(r,1)
        alpha=ramp((.55-hue)/.065)*ramp((satur-.33)/.10)*ramp((r-g-13)/13)
        domain=Image.new("L",(w,h),0); draw=ImageDraw.Draw(domain)
        px=lambda pts:[(round(x*w/420),round(y*h/748)) for x,y in pts]
        top=[(0,346),(420,362)] if view=="salon" else [(0,503),(80,506),(294,531),(420,545)]
        draw.polygon(px([*top,(420,748),(0,748)]),fill=255)
        for points in EXCLUDE.get((layout,view),[]):
            draw.polygon(px(points),fill=0)
        val=np.rint(alpha*np.asarray(domain)).astype('uint8')
        coverage=Image.fromarray(val).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3))
        mask=Image.frombytes("P",coverage.size,coverage.tobytes());mask.putpalette([255]*768)
        mask.save(HERE/f"{layout}-{view}-mask.png",transparency=bytes(range(256)),optimize=True)
