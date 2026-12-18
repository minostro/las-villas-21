"""Furniture and radiator studies in the repository's measured salon. No edits to the reference room."""
import os,sys,math
from pathlib import Path
source_dir=Path(__file__).resolve().parent
fn=source_dir.parent.parent/'panorama'/'scene.py'
dest=source_dir.parent/'images'
dest.mkdir(exist_ok=True)
N=int(os.getenv("PIXELS",680))
shots=os.getenv("SHOTS","room").split()
values=os.getenv("OPTIONS","A B").split()
mode=os.getenv('TAG','quick')
sys.argv=[str(fn),"--view","pano","--camera","umbral","--samples",os.getenv('SAMPLES','9'),"--width",str(N),"--neutral-light","--output",str(dest/"check.jpg")]
__file__=str(fn)
src=fn.read_text().split('if args.neutral_light and not cinema:\n    from tempfile')[0]
assert not 'bpy.ops.render.render' in src
# Keep the movable sofa as one assembly, including seams and all cushions.
sofa_begin,sofa_end='# Sofá único.', '# Una mesa de centro rectangular'
assert src.count(sofa_begin)==1 and src.count(sofa_end)==1
src=src.replace(sofa_begin,'beforeSofa={o.name for o in bpy.context.scene.objects}\n'+sofa_begin)
src=src.replace(sofa_end,'sofaParts=[(o,o.location.copy()) for o in bpy.context.scene.objects if o.name not in beforeSofa]\n'+sofa_end)
exec(compile(src,str(fn),'exec'),globals())
# Keep the camera, the sofa, curtains and BenQ in the room model's local metric space.
cd.type='PERSP'
cd.sensor_width=36.
cd.sensor_fit="HORIZONTAL"
sc.cycles.adaptive_threshold=.018
sc.render.image_settings.quality=97
sc.view_settings.exposure=-.34
sc.render.resolution_percentage=100
sc.render.use_persistent_data=True
area("Rebote de la corredera",(.41,2.93,1.92),(2.05,2.45,.66),22,1.65,1.6,(1.,.987,.966))
area("Luz rebotada del salón",(-.32,1.0,1.75),(1.9,2.55,.4),18,1.7,1.6,(1.,.98,.93))
proj=study["projector"]
lensX,lensY,lensZ=-X+proj["distance"]/100,proj["centreY"]/100,proj["bottom"]/100
sEnd=(study["sofa"]["centreY"]+study["sofa"]["width"]/2)/100
rear=X-lensX-.2497
side=Y-lensY-.2292/2
assert min(rear,side)>.5 and abs(sEnd-2.23)<.0001
# Keep the active device in its current location and refine visible detailing.
for ob0 in sc.objects:
    if ob0.name.startswith("Proyector ·"):ob0.hide_render=True
top=lensZ-.0841
ink=mat('Rubber · charcoal','14191c',rough=.54)
graphite=mat('Anodised graphite','2b2f32',rough=.39,metal=.38)
optical=mat('Coated lens','142938',rough=.11,metal=.72)
ring=mat('Machined metal','555655',metal=.85,rough=.25)
rim=mat("Dark bronze","554033",metal=.56,rough=.37)
cream=mat("Chalk","f7f4ea",rough=.59)
muted=mat("Juniper lacquer","616c5b",rough=.48)
teal=mat("Deep green","294840",rough=.55)
sienna=mat("Fired clay","a45d46","b67159",rough=.69)
moss=mat("Olive glazed ceramic","61653b","898558",rough=.28)
whiteware=mat("Speckle clay","cbc3b5","ede6d6",rough=.56)
amber=mat("Honey linen","b28147",rough=.67)
taupe=mat("Flax","97836b",rough=.67)
darkwood={k:mat('Smoked oak '+k,'583b26','896849','wood',.48,k) for k in 'xyz'}
prior={o.name for o in sc.objects}
with frame(lensX,lensY,lensZ,-pi/2):
    # Front of the unit faces the fireplace.
    box("Projector · shell",(0,.12485,.002),(.2292,.2497,.1642),graphite,.021)
    box("Optical face",(0,-.0004,.003),(.213,.004,.147),ink,.0019)
    box("Top trim",(0,.127,.084),(.201,.213,.0009),black,.00035)
    for i in range(22):
        for s in [-1,1]:
            box("Slotted vents",(s*.11468,.036+.0081*i,-.016),(.0006,.0045,.080),ink,.00028)
    for j in [-1,1]:
        for k in [.036,.207]:
            rod("Non-slip foot",(j*.077,k,-.0841),(j*.077,k,-.076),.012,.012,ink)
    for y0,y1,r,mm in [(-.001,-.004,.051,graphite),(-.004,-.005,.046,ring),(-.005,-.006,.044,ink),(-.006,-.0068,.038,optical),(-.0068,-.007,.027,ink)]:
        turned("Lens",(0,y0,0),[(0,r),(y0-y1,r)],mm,64,(pi/2,0,0))
    turned("Lens glass",(0,-.007,0),[(0,.026),(.001,.024),(.0025,.019),(.0035,.009),(.004,.001)],optical,48,(pi/2,0,0))
    for j in (0,1):rod("Sensor",(-.075,-.0045,.012*j),(-.075,-.002,.012*j),.003,.003,ring)
    for j in range(5):rod("Controls",((j-2)*.018,.18,.084),((j-2)*.018,.18,.085),.005,.005,ring)
    if values!=["0"]:box("Cable plate",(0,.310,top-lensZ+.0003),(.068,.026,.002),rim,.0009)
    if values!=["0"]:curves("Power lead",[[(.014,.247,-.042),(.014,.270,-.041),(.012,.279,-.042),(.007,.294,-.048),(.002,.306,-.063),(0,.310,-.084)]],ink,.003)
moving=[(o,o.location.copy()) for o in sc.objects if o.name not in prior]
stand=[o for o in sc.objects if o.name.startswith("Soporte ·")]
print('stand', [o.name for o in stand], 'rear/side',rear,side,'sofa end',sEnd,flush=True)
def board(name,x1,x2,y1,y2,z1,z2,mm,fillet=.0025):
    return box(name,((x1+x2)/2,(y1+y2)/2,(z1+z2)/2),(x2-x1,y2-y1,z2-z1),mm,fillet)
def panel(name,x1,x2,y1,y2,z1,z2,r,m,fillet=.003):
    pts=rounded_loop(x2-x1,y2-y1,r,z1,12)
    verts=pts+[(x,y,z2) for x,y,z in pts]
    n=len(pts)
    sides=[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
    ob=mesh(name,verts,[tuple(reversed(range(n))),tuple(range(n,n*2))]+sides,m,((x1+x2)/2,(y1+y2)/2,0))
    return bevel(ob,fillet,3)
def bowl(x,y,z,d,m):
    turned("Thrown bowl",(x,y,z),[(h*d,r*d) for h,r in [(0,.21),(.014,.21),(.026,.24),(.06,.33),(.12,.41),(.19,.47),(.25,.495),(.268,.50),(.274,.49),(.266,.47),(.20,.444),(.13,.391),(.08,.31),(.054,.21),(.05,.02)]],m,80)
def stack(x,y,z,n=3,s=1,rot=-.09):
    for i in range(n):
        w,d,h,mm=[(.28,.197,.029,teal),(.257,.18,.033,cream),(.235,.161,.021,sienna),(.207,.14,.025,taupe)][i]
        with frame(x,y,z,rot+i*.031):
            slab_book('Printed volume',(0,0,h*s/2),(w*s,d*s,h*s),mm)
            for xx in [-.4,-.38,.37]:
                box("Book spine tooling",(xx*w*s,-.5*d*s,.5*h*s),(.0018,.001,.87*h*s),brass,.0004)
            for xx in [-.24,-.12,.10]:
                box("Foil",(xx*w*s,-.5*d*s,.53*h*s),(.023,.001,.003*s),brass,.00035)
        z+=h*s
    return z
def books(x,y,z,n):
    for i in range(n):
        w=[.037,.026,.035,.022,.028,.036,.024,.034][i%8]
        h=[.244,.215,.207,.236,.253,.224,.199,.226][i%8]
        d=.139+.018*(.5+sin(i*9)*.5)
        mm=[teal,bookm[1],cream,sienna,bookm[0],taupe,teal,amber][i%8]
        y0=y+.01+.006*(1+sin(i*4))
        board("Paper block",x+.002,x+w-.002,y0+.005,y0+d,z+.002,z+h-.002,paper,.001)
        board("Cloth spine",x,x+w,y0,y0+.007,z,z+h,mm,.002)
        for xx in (x,x+w-.002):
            board('Cover',xx,xx+.002,y0+.004,y0+d+.001,z,z+h,mm,.0004)
        for a in (.085,.80,.835):
            board('Spine detail',x+.001,x+w-.001,y0-.0003,y0+.0007,z+h*a,z+h*a+.002,brass if i%3 else cream,.0003)
        if i%4!=2:board("Spine title",x+w*.39,x+w*.59,y0-.0004,y0+.0005,z+h*.41,z+h*.64,brass,.00025)
        x+=w+.0014
def remote(x,y,z,rot):
    with frame(x,y,z,rot):
        panel("Remote",- .024,.024,-.082,.082,0,.014,.014,cream,.002)
        for j in range(4):
            for q in [-1,0,1]:rod("Key",(q*.011,j*.013-.066,.014),(q*.011,j*.013-.066,.015),.003,.003,ink)
        rod("Remote wheel",(0,.023,.014),(0,.023,.016),.016,.016,graphite)
        rod("Remote key",(0,.023,.016),(0,.023,.017),.008,.008,ink)
        rod("Power",(0,.063,.014),(0,.063,.015),.004,.004,sienna)
def grip(cx,y,z,w):
    for k in [-1,1]:
        rod("Pull standoff",(cx+k*(w*.5-.012),y,z),(cx+k*(w*.5-.012),y-.015,z),.0038,.0038,rim)
    rod("Brushed brass pull",(cx-w*.5,y-.016,z),(cx+w*.5,y-.016,z),.004,.004,brass)
def drawer(cx,w,front,bottom,h,dep,slide=0,flutes=False):
    y=front-slide
    lo,hi=cx-w/2,cx+w/2
    board("Bottom",lo+.014,hi-.014,y+.019,y+dep,bottom+.006,bottom+.021,oak['y'])
    for a in [lo+.013,hi-.025]:
        board("Drawer side",a,a+.012,y+.018,y+dep,bottom+.016,bottom+h-.015,oak['y'])
    board("Dovetail rear",lo+.024,hi-.024,y+dep-.014,y+dep,bottom+.014,bottom+h-.015,oak['x'])
    board("Drawer front",lo,hi,y,y+.019,bottom,bottom+h,oak['x'] if not flutes else darkwood['x'],.003)
    if flutes:
        count=round(w/.016)
        for j in range(count):
            box('Fluted oak',(lo+(j+.5)*w/count,y-.004,bottom+h*.5),(.013,.011,h-.001),oak['z'],.0045)
    else:grip(cx,y,bottom+h*.53,.142)
    if slide>0 and w>.36:
        stack(cx-.104,y+.143,bottom+.022,2,.77,.02)
        remote(cx+.047,y+.144,bottom+.023,-.04)
        remote(cx+.115,y+.144,bottom+.023,-.04)
def designA(opened):
    # 62 cm front with a 30 cm return under the curtain-side wall.
    panel("A · plinth",-.563,-.057,.06,.93,.004,.069,.033,darkwood["y"])
    panel("A · return plinth",-.876,-.45,.648,.913,.004,.069,.028,darkwood["x"])
    panel("A · base",-.610,-.010,.012,.947,.065,.084,.041,oak["x"])
    panel("A · softer end",-.61,-.01,.56,.944,.073,.387,.035,oak['z'])
    panel("A · return",-.909,-.51,.610,.947,.065,.387,.042,oak['z'])
    for x1 in [-.61,-.092]:
        panel("A · front post",x1,x1+.082,.011,.149,.083,.387,.040,oak["z"])
    for xx in [-.574,-.092]:
        board("A · drawer rails",xx,xx+.046,.0111,.555,.083,.387,oak["z"],.004)
    for xx in [-.61,-.03]:
        board("A · cheek",xx,xx+.02,.057,.620,.08,.389,oak["y"])
    board("A · recess",-.557,-.063,.547,.585,.082,.387,darkwood['x'])
    board("A · reveal",-.565,-.055,.030,.552,.245,.258,darkwood['x'],.002)
    # drawer fronts clear solid rounded end posts
    drawer(-.31,.428,.011,.085,.164,.52)
    drawer(-.31,.428,.011,.255,.130,.52,.31 if opened else 0)
    # Continuous L with a small radius on the re-entrant corner.
    xy=[]
    for xx,yy,rr,begin,finish in [(-.052,.052,.052,-90,0),(-.039,.921,.039,0,90),(-.870,.910,.050,90,180),(-.870,.65,.05,180,270),(-.65,.57,.03,90,0),(-.568,.052,.052,180,270)]:
        for i in range(17):
            alpha=math.radians(begin+(finish-begin)*i/16)
            xy.append((xx+rr*cos(alpha),yy+rr*sin(alpha)))
    n=len(xy)
    facets=[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
    verts=[(x,y,z) for z in (.387,top) for x,y in xy]
    bevel(mesh('A · continuous rounded oak',verts,[tuple(reversed(range(n))),tuple(range(n,2*n))]+facets,oak['x']),.0045,4)
    branch_vase(-.745,.782,top,.62,False)
    h=stack(-.422,.762,top,2,.94,-.05)
    bowl(-.438,.739,h,.137,moss)
    remote(-.182,.495,top,.14)
def designB(opened):
    # 48 x 84 cm deck plus a shallow 94 cm full-width bookcase.
    panel("B · plinth",-.426,-.054,.052,.845,.004,.066,.014,darkwood["x"])
    board("B · lower deck",-.476,-.004,.009,.84,.065,.083,oak['x'])
    for xx in [-.476,-.026]:
        board("B · cheek",xx,xx+.022,.01,.843,.081,.394,oak['z'])
    board("B · low back",-.456,-.024,.810,.842,.065,.395,oak['x'])
    board('B · shelf',-.455,-.025,.01,.822,.242,.262,oak['x'])
    board('B · kicker',-.455,-.025,.53,.816,.082,.244,darkwood['x'])
    drawer(-.24,.422,.021,.084,.153,.491,.30 if opened else 0,True)
    panel("B · top",-.48,0,0,.84,.390,top,.018,oak['x'],.004)
    stack(-.272,.132,.262,3,.92,.01)
    remote(-.17,.523,top,.085)
    # Back unit with open display, on the wall away from the vents.
    board("B · setback",-.905,-.035,.873,1.033,.004,.065,darkwood["x"])
    board("B · backing",-.932,-.008,1.025,1.04,.062,1.117,muted)
    for x in [-.94,-.021]:
        board("B · stile",x,x+.021,.840,1.04,.062,1.10,oak['z'])
    for z in [.062,.394,.753]:
        board("B · shelf",-.919,-.021,.84,1.025,z,z+.022,oak['x'])
    board("B · top",-.94,0,.84,1.04,1.095,1.12,oak["x"])
    board("B · support",-.495,-.474,.84,1.026,.083,.395,oak['z'])
    board("B · solid back",-.474,-.019,.840,.863,.08,.394,oak['x'])
    books(-.884,.851,.416,8)
    h=stack(-.244,.938,.416,3,.788,-.043)
    bowl(-.241,.933,h,.135,whiteware)
    books(-.362,.846,.775,7)
    turned("Bottle",(-.694,.932,.775),[(0,.045),(.010,.05),(.034,.064),(.092,.067),(.139,.055),(.179,.027),(.201,.025),(.204,.026),(.205,.021),(.195,.021),(.141,.026)],whiteware,64)
    turned("Bud vase",(-.535,.928,.775),[(0,.035),(.017,.048),(.046,.052),(.071,.042),(.092,.019),(.115,.018),(.115,.013),(.090,.013)],sienna,48)
    wicker_basket(-.708,.936,.087,.342,.155,.236)
    # top is open
    branch_vase(-.708,.927,1.12,.43,False)
# Sofa-edge local coordinates. X decreases from the sofa towards the garden wall.
# Y increases towards the back wall, all distances are metres.
straw=mat("Woven oat","c39d70","dec59b","cloth",.76)
putty=mat("Putty","c4b8a1","d6c8ae","cloth",.71)
grey=mat("Linen grey","817d70","989381","cloth",.71)
auburn=mat('Clay red','883f2c',rough=.70)
navy=mat('Blue slate','394955',rough=.58)
flax=mat('Waxed flax','ded4c0','eae2cd','cloth',.72)
bone=mat("Linen white","dedbd0",rough=.60)
gold=mat("Warm shelf light","ffdfaa",rough=.38,emission=2.5)
def volumes(x,y,z,n,seed=1,small=False):
    # Vary book widths, spines, cover materials and tooling, return right edge.
    gen=random.Random(seed)
    colours=[muted,teal,bookm[0],bookm[2],taupe,amber,cream,flax,putty,grey,sienna,navy,auburn,bookm[5]]
    last=None
    for i in range(n):
        w=gen.uniform(.016,.038)
        h=gen.uniform(.182,.254) if not small else gen.uniform(.162,.216)
        d=gen.uniform(.125,.162) if not small else gen.uniform(.112,.139)
        mm=gen.choice(colours)
        if mm==last:mm=flax
        last=mm
        cy=y+gen.uniform(.001,.015)
        board("Paper",x+.002,x+w-.002,cy+.003,cy+d,z+.002,z+h-.002,paper,.0008)
        board("Linen spine",x,x+w,cy,cy+.005,z,z+h,mm,.0017)
        for xx in (x,x+w-.0018):
            board("Case",xx,xx+.0018,cy+.004,cy+d+.001,z,z+h,mm,.0004)
        col=cream if mm in (auburn,navy,teal,grey) else (brass if i%3==1 else darkwood['x'])
        for u in gen.choice([(.086,.868),(.12,.14),(.084,.785,.815),(.094,)]):
            board("Banding",x+.001,x+w-.001,cy-.0005,cy+.0002,z+h*u,z+h*u+.0016,col,.00022)
        if i%4!=2:
            for j in range(gen.randint(1,3)):
                a=z+h*(.32+j*.109)
                board("Spine",x+.44*w,x+.57*w,cy-.0005,cy+.0001,a,a+gen.uniform(.012,.018),col,.0002)
        x+=w+.0013
    return x
def filebox(x,y,z,w,d,h,m):
    with frame(x,y,z):
        board("Linen storage box",-w/2,w/2,-d/2,d/2,0,h-.02,m,.0035)
        board("Linen lid",-w/2-.003,w/2+.003,-d/2-.002,d/2+.002,h-.021,h,m,.003)
        board("Brass label frame",-.035,.035,-d/2-.002,-d/2+.001,h*.47,h*.47+.029,brass,.001)
        board("Box label",-.031,.031,-d/2-.0025,-d/2-.002,h*.47+.003,h*.47+.026,cream,.0002)
        for j in range(2):
            board("Label",-.015,.015-j*.012,-d/2-.0027,-d/2-.0025,h*.47+.015-j*.004,h*.47+.016-j*.004,taupe,.00005)
def vessel(x,y,z,r,h,material,kind=0):
    profile=[[(0,.70),(.05,.88),(.26,1),(.58,.93),(.75,.66),(.82,.39),(.97,.37),(1,.39),(1,.305),(.96,.3),(.81,.3),(.75,.48),(.40,.65),(.12,.48),(.10,.02)],
             [(0,.65),(.08,.75),(.28,1),(.68,.86),(.8,.66),(.96,.56),(1,.59),(.998,.48),(.95,.48),(.58,.63),(.18,.51),(.11,.04)],
             [(0,.66),(.01,.71),(.39,.90),(.75,1),(.96,.98),(1,.982),(.999,.90),(.80,.92),(.23,.74),(.07,.55),(.06,.01)]][kind]
    turned("Hand-thrown vase",(x,y,z),[(b*h,a*r) for b,a in profile],material,72)
def led(x1,x2,y,z,side=False):
    # Recessed strips with a wall wash, entirely above the projector.
    if side:
        board("Diffuser",y-.006,y+.006,x1,x2,z-.001,z+.002,gold,.001)
        area("Wash · side",(1.72+(x1+x2)/2,2.28-y,z-.008),(1.72+(x1+x2)/2,3.34,z-.21),1.75,x2-x1,.023,(1,.62,.32))
    else:
        board("Diffuser",x1,x2,y-.006,y+.006,z-.001,z+.002,gold,.001)
        light=area("Wash · back",(1.72+y,2.28-(x1+x2)/2,z-.008),(2.82,2.28-(x1+x2)/2,z-.206),2.3,.024,x2-x1,(1,.62,.32))
        light.data.size,light.data.size_y=x2-x1,.024
def cartridge(w,d,opened,rolling):
    # Top stays at the same height as the stand.
    name="Roll-away pedestal" if rolling else "Sideboard"
    if rolling:
        for xx in [-w+.059,-.059]:
            for yy in [.068,d-.065]:
                rod("Swivel",(xx,yy,.036),(xx,yy,.072),.011,.011,ring)
                rod("Lockable caster",(xx-.015,yy,.031),(xx+.015,yy,.031),.027,.027,ink)
                rod("Hub",(xx-.016,yy,.031),(xx+.016,yy,.031),.013,.013,ring)
        for yy in [.018,d-.033]:
            board("Caster apron",-w+.019,-.019,yy,yy+.014,.041,.063,darkwood['x'])
        for xx in [-w+.019,-.033]:
            board("Caster rail",xx,xx+.014,.032,d-.033,.041,.063,darkwood['y'])
    else: panel("Base",-w+.046,-.046,.057,d,.004,.065,.019,darkwood['x'])
    for x in [-w+.008,-.027]:
        board(name+" · end",x,x+.019,.012,d,.063,.391,oak['z'])
    board("Back",-w+.024,-.024,d-.024,d,.067,.391,oak['x'])
    board("Bottom",-w+.008,-.008,.011,d,.062,.081,oak['x'])
    board("Rear cavity",-w+.028,-.028,.50,d-.023,.082,.389,darkwood['x'])
    if rolling:
        board("Shadow reveal",-w+.026,-.026,.027,.492,.24,.253,darkwood['x'])
        drawer(-w/2,w-.060,.012,.084,.161,.470)
        drawer(-w/2,w-.060,.012,.251,.136,.47,.306 if opened else 0)
    else:
        drawer(-w/2,w-.06,.021,.085,.15,.488,.30 if opened else 0,True)
        board("Open cubby",-w+.025,-.025,.010,.502,.239,.261,oak['x'])
        stack(-w/2-.011,.139,.261,3,.914,-.013)
    panel(name+" · cap",-w,0,0,d,.389,top,.024,oak['x'],.0045)
    remote(-.087,.469,top,-.115)
def designC(opened):
    # A straight library (96 x 20 x 212). The shorter front table moves independently.
    w=.96
    board("Recessed plinth",-w+.035,-.035,.882,1.035,.004,.065,darkwood['x'])
    board("Oak backing",-w+.018,-.018,1.026,1.04,.062,2.092,oak["z"])
    for x in [-w,-.024]:
        board("Full height side",x,x+.024,.84,1.04,.064,2.092,oak['z'])
    board("Foot",-w,-0.,.84,1.04,.062,.083,oak['x'])
    board("Crown",-w,0,.84,1.04,2.092,2.120,oak['x'])
    # Pair of bypass doors below the display shelves.
    board("Lower shelf",-w+.024,-.024,.899,1.026,.277,.292,oak['x'])
    for i in range(2):
        shelf_z=[.083,.292][i]
        for j in range(3):
            filebox(-.782+j*.302,.960,shelf_z,.248,.120,.151 if not i else .185,putty if i else grey)
    for i in [1,0]:
        xx=(-.934+(.387 if opened else 0)) if i==0 else -.498
        yy=.846+i*.026
        board("Sliding door",xx,xx+.472,yy,yy+.019,.085,.527,oak['z'])
        u=xx+(.425 if i==0 else .051)
        board("Inset pull",u-.011,u+.011,yy-.001,yy+.001,.26,.366,darkwood['z'],.0008)
        board("Edge of pull",u-.006,u+.005,yy-.0015,yy,.266,.360,brass,.0007)
    levels=[.530,.848,1.163,1.475,1.784]
    for z in levels:
        board("Library shelf",-w+.024,-.024,.84,1.026,z,z+.023,oak["x"])
    for x,i in [(-.382,0),(-.597,2),(-.375,3)]:
        board("Library · stile",x,x+.021,.841,1.025,levels[i]+.023,levels[i+1],oak["z"])
    # Shaded recess and objects at realistic paperback depth.
    board("Olive book recess",-.936,-.025,1.018,1.026,.872,1.163,muted)
    led(-.910,-.049,.871,1.163)
    volumes(-.337,.852,.553,9,89)
    wicker_basket(-.66,.938,.556,.432,.156,.217)
    volumes(-.907,.850,.871,13,336)
    h=stack(-.223,.938,.871,3,.771,.02)
    bowl(-.213,.937,h,.145,sienna)
    vessel(-.79,.926,1.186,.073,.203,whiteware)
    vessel(-.664,.912,1.186,.045,.117,moss,1)
    volumes(-.542,.850,1.186,16,478)
    volumes(-.908,.852,1.498,14,34)
    filebox(-.19,.938,1.498,.268,.16,.176,grey)
    filebox(-.752,.934,1.807,.291,.16,.193,putty)
    filebox(-.444,.934,1.807,.291,.16,.193,putty)
    volumes(-.266,.85,1.807,7,183)
    cartridge(.48,.60,opened,True)
def ell(z,front=.84,end=0):
    # A single continuous corner board, anchored on both walls. Round exposed ends.
    xy=[(-1.035,.24),(-.904,.24)]
    def arc(x,y,r,a,b):
        for j in range(1,18):
            phi=math.radians(a+(b-a)*j/17)
            xy.append((x+r*cos(phi),y+r*sin(phi)))
    arc(-.904,.324,.084,-90,0)
    xy.append((-.820,front-.058))
    arc(-.762,front-.058,.058,180,90)
    xy.append((end-.090,front))
    arc(end-.09,front+.09,.09,-90,0)
    xy.extend([(end,1.08),(-1.035,1.08)])
    n=len(xy)
    sides=[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
    verts=[(x,y,h) for h in (z,z+.034) for x,y in xy]
    bevel(mesh("D · rounded wraparound shelf",verts,[tuple(reversed(range(n))),tuple(range(n,2*n))]+sides,oak['x']),.003,4)
    led(-.804,end-.075,front+.07,z)
    led(.313,.985,-.886,z,True)
def designD(opened):
    # Three floating L shelves above a low cabinet that continues to the sofa arm.
    board("D · recessed foot",-.953,-.037,.885,1.03,.004,.067,darkwood['x'])
    board("D · toe",-.99,0,.844,1.038,.063,.083,oak['x'])
    board("D · rear",-.99,0,1.022,1.039,.081,.393,oak['x'])
    for xx in [-.99,-.522,-.022]:
        board("D · ends",xx,xx+.022,.844,1.026,.082,.394,oak['z'])
    board("D · hidden back",-.5,-.022,.842,.863,.081,.391,oak['x'])
    wicker_basket(-.746,.929,.086,.364,.147,.239)
    board("D · return top",-.99,0,.840,1.04,.39,top,oak['x'],.004)
    cartridge(.50,.84,opened,False)
    volumes(-.91,.85,top,7,94)
    h=stack(-.334,.928,top,2,.79,.041)
    bowl(-.327,.935,h,.130,moss)
    for z0 in [.747,1.102,1.457]:ell(z0)
    volumes(-.665,.873,.781,8,44)
    vessel(-.245,.959,.781,.077,.175,sienna,1)
    vessel(-.102,.928,.781,.045,.123,whiteware,2)
    volumes(-.44,.859,1.136,12,175)
    bowl(-.66,.963,1.136,.169,whiteware)
    filebox(-.517,.951,1.491,.296,.186,.179,putty)
    filebox(-.205,.951,1.491,.296,.186,.179,putty)
    # Wall return, spines facing the sofa.
    with frame(0,0,0,pi/2):
        h=stack(.526,.926,.781,3,.85,-.02)
        bowl(.526,.929,h,.109,whiteware)
        volumes(.354,.850,1.136,11,873,True)
        branch_vase(.475,.92,1.491,.489)

# D+ is a local fit study, distinct from the earlier reference views.
import json
fit=json.loads((source_dir/'sofa-fit.json').read_text())
def metres(group):
    return [n/100 for n in fit[group].values()]
corner,rw,rh,rd=metres("radiator")
def configure(right):
    global forward,across,setback,offset,cw,depth,ch,travel,run,leg,sd,low,pitch
    global edge,front,screen_axis,cx,reach,sofaleft,sofafront,radiatorStart
    forward,across=metres("sofaShift")
    setback,offset,cw,depth,ch,travel=metres("lowUnit")
    run,leg,sd,low,pitch=metres('shelves')
    radiatorStart=Y-corner
    if right:
        diningCorner,setback,offset,run,low,lensOffset=metres("farRight")
        radiatorStart=-Y+diningCorner+rw if far else (-Y+sEnd-study['sofa']['width']/100+rw)/2
        forward=across=0
    edge=Y-offset-cw
    front=X-setback-depth
    screen_axis=(fireplace['centreY']+(mantel['width']+fireplace['tvBay']['width'])/2)/100
    cx=edge-screen_axis
    reach=setback-rd
    sofaleft=sEnd-across
    sofafront=-X+study["sofa"]["centreFromWall"]/100-forward-.49
    if right:
        cx=-lensOffset
        assert abs(front-2.16)<.001 and abs(front-travel+.08-lensX)<.001
        assert abs(edge-cx-lensY)<.001 and abs(1.08-setback-depth-.44)<.001
        gap=sEnd-study["sofa"]["width"]/100-radiatorStart
        diningGap=X-rd-(dining_x+.89)
        assert gap>.65 and diningGap>rw/2 and X-rd>kit[1]
        assert rh < H and radiatorStart<0 and -Y<radiatorStart-rw
        print("D+ · alternative at dining end · sofa and table clearances",gap,diningGap,flush=True)
    else:
        assert sofaleft<Y-corner-rw and reach>rw/2 and low>rh
        assert abs(front-1.43)<.001 and abs(cx+.43)<.001
        print("D+ · existing location · lateral, front and half width",round(Y-corner-rw-sofaleft,3),round(reach,3),round(rw/2,3),flush=True)
    assert abs(sofaleft-(Y-run-.05))<.001 and abs(sofaleft+.05-edge)<.001
    assert X-leg>1.765 and sofafront>.79+.4
    assert -.602<cx-.115<cx+.115<-.028
    assert abs(travel-.44)<.001 and depth>=travel+.055
    assert abs(screen_axis-2.25)<.001
    assert min(Y-(edge-cx)-.115,X-(front-travel+.08+.2497))>.5
    # Approximate folded curtain outer limits, per the room scene.
    assert front>1.765 or edge+cw<2.985
    assert front-travel>1.765 or edge+.603<2.985
def radiator(screen):
    # The walkthrough shows the white sections, but not the connections.
    # Pipes and valves are illustrative. Keep the screen open on four edges.
    ceramic = mat("Ivory enamel","efede6",rough=.39)
    nut = mat("Satin valve","b9b4aa",metal=.68,rough=.32)
    with frame(X,radiatorStart,0,-pi/2):
        z0=.12
        for z in [z0+.052,z0+rh-.052]:
            rod("Header",(-.007,-.077,z),(rw+.007,-.077,z),.026,.026,ceramic)
        for i in range(13):
            a=i*rw/13+.002
            b=(i+1)*rw/13-.002
            board("Enamel fin",a,b,-rd,-rd+.021,z0,z0+rh,ceramic,.005)
            board("Cast section",a+.015,b-.015,-rd+.018,-.036,z0+.018,z0+rh-.018,ceramic,.007)
            board("Top slot",a,b,-.055,-.043,z0+.013,z0+rh-.012,ceramic,.004)
            for k in range(3):
                board("Convector",a+.009,b-.009,-.118+k*.018,-.115+k*.018,z0+.035,z0+rh-.033,ceramic,.001)
        for i,x in enumerate([-.046,rw+.046]):
            z=z0+(.052 if i else rh-.052)
            rod("Tail",(0 if not i else rw,-.077,z),(x,-.077,z),.011,.011,nut)
            rod("Elbow",(x,-.077,z),(x,-.077,z-.043),.016,.016,nut)
            rod("Return to wall",(x,-.077,z-.043),(x,0,z-.043),.009,.009,ceramic)
            rod("Escutcheon",(x,-.007,z-.043),(x,0,z-.043),.021,.021,nut)
            if not i:
                rod("Valve",(x,-.077,z),(x-.04,-.077,z),.019,.019,ceramic)
                rod("Control",(x-.04,-.077,z),(x-.081,-.077,z),.024,.021,ceramic)
        if screen:
            for z in (.11,.73):
                board("Removable rail",-.05,rw+.05,-.208,-.194,z-.012,z+.012,oak['x'])
                for x in (.033,rw-.033):
                    board("Mount",x-.008,x+.008,-.194,-.003,z-.005,z+.005,rim)
            for i in range(32):
                x=-.041+i*(rw+.082)/31
                board("Oak screen",x-.009,x+.009,-.228,-.207,.09,.75,oak['z'],.004)
    if right:
        assert abs(radiatorStart-rw+Y-(.25 if far else .7525))<.001
        assert radiatorStart-rw> -Y and radiatorStart+.13<-.81
        assert abs(X-rd-(dining_x+.89)-1.37)<.001
        if not far:
            assert abs((radiatorStart-rw)+Y-(-.81-radiatorStart))<.001
def plusShelves():
    if right:
        with frame(X-1.08,edge,0,-pi/2):
            for i in range(3):ell(low+pitch*i,.44 if i==0 else .84)
            volumes(-.665,.695,.781,8,44)
            vessel(-.245,.712,.781,.077,.175,sienna,1)
            vessel(-.102,.698,.781,.045,.123,whiteware,2)
            volumes(-.44,.859,1.136,12,175)
            bowl(-.66,.963,1.136,.169,whiteware)
            volumes(-.436,.882,1.491,10,892,True)

            with frame(0,0,0,pi/2):
                h=stack(.526,.926,.781,3,.85,-.02)
                bowl(.526,.929,h,.109,whiteware)
                volumes(.354,.850,1.136,11,873,True)
                branch_vase(.475,.92,1.491,.489)
        return
    # Center of the deeper display shelf is left open above the radiator.
    with frame(X-1.08,Y-1.035,0,-pi/2):
        for i in range(3):
            ell(low+pitch*i,1.08-sd,run-1.035)
        volumes(-.685,.873,low+.034,10,44)
        vessel(.085,.959,low+.034,.077,.175,sienna,1)
        vessel(.235,.928,low+.034,.045,.123,whiteware,2)
        volumes(-.18,.859,low+pitch+.034,15,175)
        bowl(-.60,.963,low+pitch+.034,.169,whiteware)
        volumes(-.114,.882,low+2*pitch+.034,10,892,True)

        with frame(0,0,0,pi/2):
            h=stack(.526,.926,low+.034,3,.85,-.02)
            bowl(.526,.929,h,.109,whiteware)
            volumes(.354,.850,low+pitch+.034,11,873,True)
            branch_vase(.475,.92,low+2*pitch+.034,.489)
def plusBase(opened,stored,plan):
    # One movable, 96 cm oak bookcase. Local y=0 is the closed front.
    d=0 if stored else -travel
    for x in [-.89,-.064]:
        for y in [.064,.43]:
            rod("Recessed caster",(x-.015,y,.032),(x+.015,y,.032),.028,.028,ink)
            board("Caster bracket",x-.017,x+.017,y-.014,y+.014,.047,.075,ring)
    panel("D+ · plinth",-.922,-.037,.029,.476,.042,.063,.018,darkwood['x'])
    panel("D+ · sill",-cw,0,0,depth,.063,.082,.022,oak['x'])
    board("D+ · back",-cw+.005,-.005,.481,.50,.08,.747,muted)
    for xx in [-cw,-.631,-.022]:
        board("D+ · upright",xx,xx+.022,.005,.481,.081,.747,oak['z'],.003)
    drawer(-.785,.298,.010,.085,.294,.42,.328 if opened and not stored else 0,True)
    if opened and not stored:
        stack(-.785,-.162,.108,3,.78,.02)

    for z in [.085,.214]:
        drawer(-.315,.576,.010,z,.122,.431,.385 if opened and stored and z>.2 else 0,True)
    for xx,zz in [(-.785,.307),(-.315,.275),(-.315,.144)]:
        grip(xx,0-(.385 if opened and stored and zz==.275 else .328 if opened and not stored and xx==-.785 else 0),zz,.117)
    board("D+ · books",-.938,-.631,0,.481,.381,top,oak['x'])
    board("D+ · cable well",-.609,-.022,.005,.48,.341,.353,darkwood['x'])
    for x in [-.583,-.073]:
        for a in range(3):
            yy=d*a/2
            z=.353+a*.01035
            board("D+ · runner",x,x+.025,yy,yy+.45,z,z+.01035,rim if a!=1 else ring,.0012)
    panel("D+ · sliding shelf",-.603,-.028,d,d+.46,top-.032,top,.021,oak['x'],.003)
    board("D+ · tray lip",-.60,-.031,d,d+.018,.348,top-.029,oak['x'],.0025)
    board("D+ · finger recess",-.38,-.25,d-.001,d+.001,.358,.37,darkwood['x'],.001)
    board("D+ · cord cover",cx-.019,cx+.019,d+.37,d+.46,.365,top-.032,rim,.002)
    remote(-.48 if right else -.139,d+.218,top,.05)
    for i in range(37):
        xx=-.606+.0157*i
        board("D+ · oak lining",xx,xx+.01,.466,.481,.418,.746,oak['z'],.004)
    end=volumes(-.918,.039,top,9,89)
    assert end<-.631
    if not plan:
        if not right:panel("D+ · cap",-cw,0,0,depth,.722,.75,.034,oak['x'],.004)
        board("Recessed light",-.921,-.046,.079,.085,.72,.722,gold,.001)
        area("D+ · warm niche",(front+.085,edge+.48,.71),(front+.22,edge+.48,.46),2.9,.84,.02,(1,.66,.36))
        if not right:h=stack(-.737,.224,.75,3,.87,-.04)
        if not right:bowl(-.753,.24,h,.137,moss)
    assert d<d+.08-.007<d+.08+.2497<d+.39+.013<d+.46<=.466
    assert top+.1682<.722 and (stored or d+.3297<0)
    print("D+ · lens to screen, lateral position",round(X+front+d+.08,3),round(edge-cx,3),flush=True)

def shoot(design,view):
    plus=design in 'EFGHJKLM'
    above=view in ('plan','whole')
    for o in sc.objects:
        if o.name.startswith(("Techo continuo","Cornisa de pared","Galería de cortinas","Motor del ventilador","Aro de downlight","Óptica de downlight","Dintel","Detector del techo","Aspa del ventilador")):
            o.hide_render=above
    cd.type="ORTHO" if above else "PERSP"
    if above:
        cam.location=(1.967,2.393,5.2)
        cam.rotation_euler=(0,0,-pi/2)
        cd.ortho_scale=2.03
        sc.render.resolution_y=N
        if plus:
            cam.location=(1.62,2.09,5.20)
            cd.ortho_scale=2.91
        if plus and right:
            cam.location=(1.62,2.09,5.20)
        if view=='whole':
            cam.location=(0.,0.,6.)
            cd.ortho_scale=7.1
    else:
        if not plus:
            pos,aim,lens,aspect={
                'full':((-.36,1.265,1.318),(2.32,2.438,1.068),48,.795),
                'room':((-.12,1.753,1.325),(2.175,2.37,.673),44,1.065),
                'open':((.10,1.80,1.998),(2.08,2.44,.552),42,1.043),
                'wide':((-1.35,1.36,1.41),(2.28,1.585,1.015),29,1.73),
                'detail':((.048,2.904,1.061),(2.032,2.433,.484),44,1.26)
            }[view if view not in ('place','finish','wall','angle') else 'full']
        else:
            pos,aim,lens,aspect={
                'full':((-.95,1.24,1.46),(1.96,2.37,1.0),49,.795),
                'room':((-.38,2.18,1.21),(1.57,2.35,.585),43,1.065),
                'open':((-.29,2.46,1.88),(1.5,2.32,.546),41,1.043),
                'wide':((-1.82,1.49,1.55),(2.04,1.016,1.027),26.5,1.71),
                'detail':((2.345,.38,1.61),(2.269,2.37,.56),29,1.12),
                'service':((1.52,2.94,1.66),(2.58,2.395,.50),25,1.12),
                'reverse':((-.58,2.973,1.48),(1.952,1.803,.947),29,1.22),
            }[view if view not in ('place','finish','wall','angle') else 'full']
        if plus and view=='service' and not stored:
            pos,aim,lens,aspect=(2.345,.38,1.61),(2.269,2.37,.56),29,1.12
        if plus and right:
            pos,aim,lens,aspect={
                'full':((-.42,1.52,1.37),(2.32,2.475,.985),50,.795),
                'room':((.07,2.188,1.146),(2.317,2.565,.618),50,1.065),
                'open':((.235,2.488,1.68),(2.17,2.686,.552),49,1.043),
                'wide':((-1.60,1.36,1.41),(2.28,1.493,1.015),27,1.71),
                'service':((.45,-1.10,1.62),(2.60,-2.315,.60),32,1.12) if stored else ((1.53,-1.49,1.5),(2.60,-2.506,.53),24,1.12),
                'reverse':((-.55,3.06,1.35),(2.33,2.021,.94),35,1.22),
            }[view if view not in ('place','finish','wall','angle') else 'full']
        if view in ('place','finish','wall','angle'):
            center=radiatorStart-rw/2
            pos,aim,lens,aspect={
                'place':((.787,-1.641,1.17),(2.74,-1.805,.686),21,1.51),
                'finish':((1.37,center+.69,.984),(2.793,center,.442),31,1.30),
                'wall':((-2.39,-.22,1.46),(2.36,-.035,1.00),24,2.06),
                'angle':((.039,-.07,1.49),(2.55,-1.756,.725),32,1.26)
            }[view]
        cam.location=pos
        cam.rotation_euler=(Vector(aim)-Vector(pos)).to_track_quat('-Z','Y').to_euler()
        cd.lens=lens
        sc.render.resolution_y=round(N/aspect)
    sc.render.filepath=str(dest/(mode+'-'+design+'-'+view+'.jpg'))
    bpy.ops.render.render(write_still=True)
for alt in values:
    plus=alt in 'EFGHJKLM'
    right=alt in 'GHJKLM'
    far=alt in 'KM'
    screen=alt in 'LM'
    stored=alt in 'FHJKLM'
    if plus:configure(right)
    for obj,base in sofaParts:
        obj.location=base+Vector((-forward,-across,0)) if plus else base
    for obj,base in moving:
        if plus:delta=Vector((front+.08-(0 if stored else travel)-lensX,edge-cx-lensY,0))
        obj.location=base+delta if plus else base
    for view in shots:
        for obj0 in stand:obj0.hide_render=alt!='0'
        prev={o.name for o in sc.objects}
        rng.seed(75)
        if plus:
            if alt in 'JKLM':
                area('Reflected light from the garden',(.31,1.71,1.845),(2.5,-1.8,.735),65,1.48,1.34,(1,.969,.93))
            radiator(screen)
            if view not in ('plan','whole'):plusShelves()
            with frame(front,edge,0,-pi/2):
                plusBase(view=='open',stored,view in ('plan','whole'))
        else:
            with frame(1.72,2.28,0,-pi/2):
                if alt=='A':designA(view=="open")
                if alt=='B':designB(view=="open")
                if alt=='C':designC(view=="open")
                if alt=='D':designD(view=="open")
        shoot(alt,view)
        for o in list(sc.objects):
            if o.name not in prev:bpy.data.objects.remove(o,do_unlink=True)
