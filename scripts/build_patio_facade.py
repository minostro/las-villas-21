"""Rectify measured entrance-courtyard elevations from native survey photos and visit frames.

    python scripts/build_patio_facade.py /path/to/IMG_2958.mp4

Requires OpenCV with FFmpeg/WebP and NumPy. Source coordinates are listed in
upright image pixels (BL, BR, TR, TL). Model coordinates refer to the original
plan sheet (x and y), with vertical distances in metres. Only the two stepped
facade edges and their 3.10 m setback come from the drawing; garden depths,
outbuilding/planter details and mounting heights use the survey approximation.
"""
import argparse
import json
from functools import lru_cache
from pathlib import Path

from patio_registration import street_corners

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
HOUSE = Path('design/proposals/house')
MEDIA = HOUSE / 'media/ground'
OUT = MEDIA / 'patio-surfaces/facade'
ENTRY = MEDIA / 'patio-IMG_2959.jpg'
SURVEY = MEDIA / 'patio-fachada-inspeccion.jpg'
APPRAISAL = Path('site/photos/appraisal/page-33-im40.jpg')
GATE = Path('site/photos/building-survey/page-12-image67.jpg')
LABELS = {ENTRY: 'IMG_2959 · fotografía original', SURVEY: 'Inspección · pág. 1, imagen 14',
          APPRAISAL: 'Tasación · pág. 33, imagen 40', GATE: 'Inspección · pág. 12, imagen 67'}


def front(x0, x1, z, bottom, top):
    return [[x0,bottom,z],[x1,bottom,z],[x1,top,z],[x0,top,z]]


def side(x, near, far, bottom, top):
    # Looking east from the courtyard; along the photo to the right is +plan Y.
    return [[x,bottom,near],[x,bottom,far],[x,top,far],[x,top,near]]


def back(east, west, z, bottom, top):
    return front(east, west, z, bottom, top)


def build(clip):
    directory = ROOT / OUT
    directory.mkdir(exist_ok=True, parents=True)
    frames = directory / 'frames'
    frames.mkdir(exist_ok=True)
    cap = cv2.VideoCapture(str(clip))
    if not cap.isOpened():
        raise ValueError(f'Could not decode {clip}')
    if abs(cap.get(cv2.CAP_PROP_FPS)-30) > .05:
        raise ValueError('This calibration requires the 30 fps visit master.')
    manifest = []

    @lru_cache(maxsize=None)
    def source(asset):
        if isinstance(asset, Path):
            native = cv2.imread(str(ROOT / asset))
            if native is None:
                raise ValueError(f'Missing original: {asset}')
            return native, asset, LABELS[asset]
        cap.set(cv2.CAP_PROP_POS_FRAMES, asset*30)
        ok, native = cap.read()
        if not ok or native.shape[:2] != (910,512):
            raise ValueError('Source master must decode upright at 512 × 910.')
        path = OUT / 'frames' / f'IMG_2958-{asset:02d}s.webp'
        if not cv2.imwrite(str(ROOT / path), native, [cv2.IMWRITE_WEBP_QUALITY, 101]):
            raise IOError(path)
        return native, path, f'IMG_2958 · 00:{asset:02d}'

    def save_surface(name,label,pixels,world,original,citations):
        path = OUT / f'{name}.webp'
        if not cv2.imwrite(str(ROOT / path),pixels,[cv2.IMWRITE_WEBP_QUALITY,101]):
            raise IOError(path)
        coordinates=street_corners(world) if name.startswith(('side-', 'back-', 'beyond-')) else world
        entry=dict(id=name,label=label,image=str(path),corners=coordinates,original=str(original),sources=citations)
        manifest.append(entry)
        return entry

    def patch(name, label, asset, points, world, *, include=(), omit=(), size=None, scale=1, base_mask=None, stucco=None, repeat=None, shift_patch=None):
        native, original, citation = source(asset)
        if shift_patch:
            # The slender tree tip overlaps the eave in the source photograph.
            # Continue the observed roof line from immediately beside the tip.
            contour,dx,dy=shift_patch
            region=np.zeros(native.shape[:2],np.uint8)
            cv2.fillPoly(region,[np.int32(contour)],255)
            y,x=np.where(region>0)
            native=native.copy()
            native[y,x]=native[y+dy,x+dx]
        corners = np.float32(points) * scale
        if not cv2.isContourConvex(corners):
            raise ValueError(f'Non-convex source on {name}')
        lengths = np.linalg.norm(np.roll(corners, -1, axis=0)-corners,axis=1)
        width, height = size or (max(lengths[0],lengths[2]), max(lengths[1],lengths[3]))
        width,height = max(3,round(width)),max(3,round(height))
        dest = np.float32([[0,height-1],[width-1,height-1],[width-1,0],[0,0]])
        transform = cv2.getPerspectiveTransform(corners,dest)
        error = np.linalg.norm(cv2.perspectiveTransform(corners[None,:,:],transform)[0]-dest,axis=1)
        if not np.all(np.isfinite(error)) or max(error)>.01:
            raise ValueError(f'Invalid registration on {name}: {error}')
        alpha = np.full(native.shape[:2], 0 if include else 255, np.uint8)
        for path in include:
            cv2.fillPoly(alpha, [np.int32(np.rint(np.float32(path)*scale))], 255)
        if stucco:
            # Uniform plaster hidden by the hoop or by leaves is sampled from
            # visibly bare plaster of this same facade. Keep that documented
            # material reconstruction local to the occlusion, and keep each
            # physical opening and plant on its own separately measured plane.
            donor, box = stucco
            donor_image,_,donor_label = source(donor)
            x0,y0,x1,y1=box
            panel=donor_image[y0:y1,x0:x1]
            coverage=np.zeros_like(alpha)
            for path in omit:
                cv2.fillPoly(coverage,[np.int32(np.rint(np.float32(path)*scale))],255)
            iy,ix=np.where(coverage>0)
            if len(iy):
                replacement=cv2.resize(panel,(int(ix.max()-ix.min()+1),int(iy.max()-iy.min()+1)),interpolation=cv2.INTER_CUBIC)
                original_patch=native.copy()
                original_patch[iy,ix]=replacement[iy-iy.min(),ix-ix.min()]
                native=original_patch
        else:
            for path in omit:
                cv2.fillPoly(alpha, [np.int32(np.rint(np.float32(path)*scale))], 0)
        if base_mask is not None:
            alpha = cv2.bitwise_and(alpha,base_mask(native))
        # Premultiplication prevents black or bright rims around real foliage
        # where interpolation samples outside a hand-traced alpha mask.
        frac=alpha.astype(np.float32)/255
        warped=cv2.warpPerspective(native.astype(np.float32)*frac[:,:,None],transform,(width,height),flags=cv2.INTER_LINEAR)
        af=cv2.warpPerspective(frac,transform,(width,height),flags=cv2.INTER_LINEAR)
        rgb=np.rint(warped/np.maximum(af[:,:,None],.0001)).clip(0,255).astype('uint8')
        image=np.dstack((rgb,np.rint(af*255).astype('uint8')))
        if repeat:
            # Mirror the edges of the original material sample. The length of
            # a real bed never enlarges a bucket, a bush or a patch of paving.
            ru,rv=repeat
            row=np.concatenate([image if (i%2==0) else image[:,::-1] for i in range(ru)],axis=1)
            image=np.concatenate([row if (i%2==0) else row[::-1] for i in range(rv)],axis=0)
        if not np.any(image[:,:,3]):
            raise ValueError(f'Empty photograph: {name}')
        entry=save_surface(name,label,image,world,original,[citation])
        if repeat:
            entry['repair']='Muestra fotográfica del material repetida a lo largo del elemento medido.'
        if stucco:
            if donor_label not in entry['sources']:
                entry['sources'].append(donor_label)
            entry['repair']='El enlucido tapado en esta toma utiliza una muestra de esta misma pared.'

    # The upper main opening is registered independently from the projecting
    # entrance surround. IMG_2959 is the one view with all three shutter leaves
    # clear of the portable backboard. Coordinates here use a half-size print.
    main_sill, main_head = 3.54, 4.83
    main_left, main_right = (198 + (v-563)/90*101 for v in [580,635])
    kitchen_left, kitchen_right = (299 + (v-656)/105*118 for v in [684,741])
    patch('front-upper-shutter','Contraventana de tres hojas sobre la entrada',ENTRY,
          [(220,218),(392,264),(372,190),(229,147)],front(main_left,main_right,707.1,main_sill,main_head),scale=2)
    # Independent stucco around the shutter: source obscured by the basketball
    # equipment or the tile canopy is transparent, so the real toggle still works.
    patch('front-upper-stucco','Enlucido y remate del cuerpo de entrada',17,
          [(174,338),(409,315),(402,-9),(174,58)],front(198,299,705.4,2.54,5.44),
          omit=[[(218,177),(344,147),(351,257),(220,280)],[(194,255),(300,236),(307,307),(269,320),
                 (256,344),(237,347),(231,330),(199,322)],[(170,337),(384,313),(388,333),(170,358)]],stucco=(17,(353,152,390,273)))
    patch('front-stucco','Frente enlucido del portal de entrada',17,
          [(201,550),(417,573),(411,319),(176,340)],front(198,299,705.4,.15,2.54),
          omit=[[(170,330),(386,310),(390,346),(177,358)],[(201,376),(367,365),(373,574),(203,555)],
                [(222,316),(264,309),(278,585),(226,575)]],stucco=(17,(373,421,407,548)))
    patch('front-door','Puerta principal de madera y fijo enrejado',SURVEY,
          [(161,569),(270,574),(272,422),(172,422)],front(232.5,264.5,706.1,.015,2.12),
          omit=[[(257,538),(274,537),(274,584),(257,584)]])
    patch('front-entry-light','Luz del acceso bajo el tejaroz',ENTRY,
          [(240,484),(374,487),(370,433),(241,435)],front(239.4,258.4,705.4,2.12,2.36),scale=2)
    patch('front-pier-plaque','Placa en la jamba derecha de la entrada',ENTRY,
          [(476,460),(515,465),(508,411),(471,408)],front(269.5,273.7,714.75,2.01,2.32),scale=2)
    patch('front-canopy','Tejas y testas del tejaroz de entrada',ENTRY,
          [(107,222),(540,322),(539,306),(100,196)],front(224.5,272.5,721.4,2.15,2.27),scale=2,
          include=[[(101,205),(119,208),(128,205),(143,206),(157,215),(166,221),(175,221),(184,217),
                    (194,218),(205,223),(214,230),(225,230),(232,225),(243,224),(256,230),(265,238),
                    (275,240),(284,235),(294,237),(302,244),(312,250),(321,250),(330,246),(338,246),
                    (349,253),(356,258),(367,260),(377,257),(386,260),(394,264),(402,271),(411,272),
                    (422,268),(431,270),(439,276),(447,280),(456,281),(466,278),(475,280),(483,287),
                    (492,289),(502,288),(512,287),(535,300),(539,313),(534,320),(103,225)]])
    patch('front-recess','Retorno entre el vestíbulo y la cocina',SURVEY,
          [(323,588),(346,535),(348,225),(325,94)],side(299.3,705,612,.13,5.44))
    # Kitchen shutters and door cannot share a plane: the lower timber louvres
    # sit forward from the door by approximately a quarter metre in the model.
    patch('kitchen-door','Puerta exterior de la cocina',SURVEY,
          [(357,540),(404,543),(403,434),(357,434)],front(307.4,336.6,613.1,.018,2.16))
    patch('kitchen-shutter','Contraventanas bajas de la cocina',SURVEY,
          [(409,489),(480,493),(478,437),(409,436)],front(345.4,398.6,619.9,1.10,2.24))
    patch('kitchen-upper-shutter','Contraventana del dormitorio 2 sobre la cocina',SURVEY,
          [(376,348),(459,346),(456,284),(376,290)],front(kitchen_left,kitchen_right,614.1,main_sill,main_head))
    patch('neighbor-shutter','Contraventana de la vivienda contigua',8,
          [(254,251),(316,260),(315,202),(254,190)],front(426.7,474.2,614.1,main_sill,main_head))
    # Use uninterrupted bands of the actual wall at their elevation. Source
    # openings are kept out of the masonry textures to avoid a second shutter.
    patch('kitchen-upper-wall','Enlucido y alero sobre la cocina',SURVEY,
          [(351,412),(499,413),(503,207),(350,226)],front(299,417,612.4,2.60,5.44),
          omit=[[(372,287),(460,280),(463,349),(372,352)]],stucco=(SURVEY,(465,280,494,376)))
    patch('kitchen-lower-wall','Enlucido del frente de cocina',SURVEY,
          [(350,537),(500,548),(502,385),(350,384)],front(299,417,612.4,.15,2.59),
          omit=[[(344,408),(409,408),(410,435),(407,435),(406,549),(353,548),(353,435),(345,432)],
                [(406,434),(481,435),(484,496),(406,492)],[(459,499),(505,498),(507,565),(481,560),(479,518),(459,511)]],stucco=(SURVEY,(416,498,450,535)))
    patch('neighbor-upper-wall','Enlucido de la vivienda tras la jardinera',9,
          [(163,297),(297,310),(296,144),(166,110)],front(417,513.8,612.4,2.60,5.44),
          omit=[[(202,188),(271,203),(273,269),(202,253)]],stucco=(9,(169,170,198,229)))
    patch('kitchen-canopy','Tejaroz de la salida de cocina',SURVEY,
          [(346,425),(408,427),(406,412),(347,412)],front(301.1,342.9,621.3,2.18,2.34),
          include=[[(346,417),(351,413),(355,414),(359,410),(364,411),(368,413),(373,410),(377,411),
                    (381,413),(386,410),(391,410),(395,413),(400,411),(405,413),(408,418),(407,425),(347,425)]])
    # Neighbour's east wall ends at the gate-end lattice: tap, chimney and
    # wall-mounted vent identify this junction on the sweep and inspection 67.
    patch('side-kitchen-lattice','Celosía y murete junto a la salida de cocina',9,
          [(233,418),(326,433),(327,327),(234,346)],side(415.95,616,674,.44,1.92))
    side_wall=[[416.3,.27,674],[416.3,.27,828],[416.3,2.40,828],[416.3,2.82,674]]
    # There is no ornament on this leaf-occluded face. Use the actual, contiguous
    # plaster between the kitchen-end joint and the tree, photographed on the
    # same wall. The vent, eave, chimney and tree have their own depth below.
    patch('side-outbuilding','Enlucido del muro de la construcción vecina',6,
          [(69,424),(163,423),(163,236),(65,224)],side_wall)
    manifest[-1]['repair']='El enlucido continuo utiliza la muestra visible a la izquierda del árbol en la misma pared.'
    patch('side-eave','Cornisa inclinada de la construcción vecina',6,
          [(44,216),(359,266),(363,237),(39,187)],
          [[413.4,2.78,674],[413.4,2.32,828],[413.4,2.57,828],[413.4,3.02,674]],
          shift_patch=([(220,222),(245,222),(249,264),(225,261)],-35,-5))
    patch('side-chimney','Chimenea sobre el muro vecino',6,
          [(176,210),(240,221),(259,107),(168,82)],side(418,739,770,2.46,3.98),
          include=[[(169,89),(174,83),(181,85),(185,93),(200,94),(206,98),(233,103),(239,107),
                    (247,122),(250,133),(258,135),(260,142),(249,146),(242,145),(239,220),(176,210),(176,112),(170,106)]])
    def planting_mask(frame):
        blue,green,red=cv2.split(frame.astype(np.int16))
        return np.uint8((green>red-2)&(blue<118)&(red<91))*255

    patch('side-planting','Plantas y brocal junto a la cocina',7,
          [(147,462),(336,516),(343,439),(146,414)],side(401.5,618,726,.055,.73),
          include=[[(147,437),(157,439),(165,431),(176,431),(179,423),(187,432),(194,430),(199,438),
                    (212,430),(221,434),(226,440),(239,438),(253,449),(268,443),(279,450),(287,453),
                    (302,459),(312,457),(323,462),(333,451),(339,451),(337,512),(146,460)]],base_mask=planting_mask)
    patch('side-vent','Respiradero en la jardinera',7,
          [(336,504),(381,519),(385,439),(340,434)],side(401.1,727,745,.13,.81),
          include=[[(336,451),(345,445),(354,444),(361,438),(368,437),(374,428),(380,429),(387,438),
                    (389,447),(385,467),(382,511),(376,514),(338,503)]])
    def tree_and_pot(frame):
        # One continuous exposure registers the branches, the very thin trunk
        # and the pot all the way to its contact with the soil. Remove slats of
        # the lattice from the source with a per-pixel mask. Their dark holes
        # look deceptively leaf-like behind the rightmost twig.
        blue,green,red=cv2.split(frame.astype(np.int16))
        mask=np.zeros(frame.shape[:2],np.uint8)
        cv2.fillPoly(mask,[np.int32([(174,294),(187,294),(200,313),(219,318),(229,327),
            (238,323),(232,298),(228,276),(230,265),(224,249),(226,225),(238,225),
            (243,237),(237,254),(248,274),(245,293),(255,309),(251,324),(258,345),
            (263,356),(274,348),(283,350),(276,368),(272,382),(270,391),(289,392),
            (299,387),(311,390),(310,405),(297,407),(287,408),(281,415),(266,419),
            (255,424),(240,414),(222,416),(208,400),(217,389),(202,384),(197,367),
            (184,349),(179,340),(186,337),(184,325),(179,317)])],255)
        mask[(blue>138)|(red>112)]=0
        # Discard detached bits of lattice or wall. A very short closing joins
        # antialiased genuine leaves before sizing components, without fattening them.
        joined=cv2.dilate(mask,np.ones((3,3),np.uint8),iterations=1)
        n,components,stats,_=cv2.connectedComponentsWithStats(joined)
        if n>1: mask[components!=1+np.argmax(stats[1:,cv2.CC_STAT_AREA])]=0
        cv2.fillPoly(mask,[np.int32([(258,411),(262,410),(263,475),(258,482)])],255)
        cv2.fillPoly(mask,[np.int32([(237,479),(241,478),(251,478),(261,476),(272,477),
            (281,479),(282,481),(280,489),(278,501),(276,505),(268,507),
            (256,508),(247,506),(242,504),(240,498)])],255)
        return mask

    patch('side-tree','Arbolito y maceta al pie de la chimenea',6,
          [(168,509),(313,509),(313,222),(168,222)],side(406,760,791,.302,2.46),base_mask=tree_and_pot)

    # Register actual diamonds across the whole gate-end fence. Tracking the
    # intervening video frames supplies the common plane even where the two
    # endpoint frames only partly overlap. Independent four-corner warps on
    # the two halves would change the diamond angle at their joint.
    def continuous_lattice():
        im4,original4,citation4=source(4)
        im5,original5,citation5=source(5)
        gray=cv2.cvtColor(im4,cv2.COLOR_BGR2GRAY)
        mask=np.zeros_like(gray)
        cv2.fillPoly(mask,[np.int32([(4,303),(368,304),(355,551),(2,533)])],255)
        tracked=cv2.goodFeaturesToTrack(gray,450,.012,4,mask=mask)
        first=tracked.copy()
        cap.set(cv2.CAP_PROP_POS_FRAMES,121)
        for _ in range(30):
            ok,frame=cap.read()
            if not ok: raise ValueError('Missing lattice tracking frame')
            next_gray=cv2.cvtColor(frame,cv2.COLOR_BGR2GRAY)
            forward,status,error=cv2.calcOpticalFlowPyrLK(gray,next_gray,tracked,None,winSize=(19,19),maxLevel=3)
            backward,back_status,_=cv2.calcOpticalFlowPyrLK(next_gray,gray,forward,None,winSize=(19,19),maxLevel=3)
            delta=np.linalg.norm(backward-tracked,axis=2)[:,0]
            keep=(status[:,0]==1)&(back_status[:,0]==1)&(delta<.95)&(error[:,0]<20)
            tracked,first,gray=forward[keep],first[keep],next_gray
        homography,inliers=cv2.findHomography(tracked,first,cv2.RANSAC,1.3)
        differences=np.linalg.norm(cv2.perspectiveTransform(tracked,homography)-first,axis=2)[:,0]
        if inliers.sum()<50 or np.median(differences[inliers[:,0]>0])>.4:
            raise ValueError('Native lattice registrations no longer agree')
        left=cv2.perspectiveTransform(np.float32([[[110,421],[114,305]]]),homography)[0]
        source_corners=np.float32([left[0],[372,453],[384,284],left[1]])
        width,height=750,179
        destination=np.float32([[0,height-1],[width-1,height-1],[width-1,0],[0,0]])
        to_wall=cv2.getPerspectiveTransform(source_corners,destination)
        right=cv2.warpPerspective(im4,to_wall,(width,height))
        left=cv2.warpPerspective(im5,to_wall@homography,(width,height))
        # X=320..360 lies well inside both photos, clear of the street pillar.
        alpha=np.clip((np.arange(width)-320)/40,0,1)[None,:,None]
        texture=np.rint(right*alpha+left*(1-alpha)).astype(np.uint8)
        cut=round(width*(417-315)/(417-275.1))
        save_surface('back-lattice-east','Celosía entre el arbolito y el bajante',texture[:,:cut],
                     back(417,315,826.7,.97,1.90),original5,[citation5,citation4])
        save_surface('back-lattice-west','Celosía entre el bajante y la cancela',texture[:,cut:],
                     back(315,275.1,826.7,.97,1.90),original4,[citation4,citation5])
    continuous_lattice()
    plaster=[(137,535),(201,537),(203,456),(139,455)]
    patch('back-plaster-east','Murete de la jardinera hacia la cancela',4,
          plaster,back(417,315,826.7,.30,.969),repeat=(6,1))
    patch('back-plaster-west','Murete junto a las escaleras de la cancela',4,
          plaster,back(315,275.1,826.7,.30,.969),repeat=(2,1))
    patch('back-tap','Grifo del murete de la entrada',4,
          [(73,507),(100,507),(100,478),(73,478)],back(349.6,344.5,826.35,.55,.72),
          include=[[(74,481),(80,481),(83,479),(87,478),(92,481),(93,485),
                    (91,488),(98,490),(97,497),(93,499),(91,495),(88,495),
                    (88,501),(83,503),(80,499),(82,495),(81,491),(76,488)]])
    # All the bed tops use the same actual unoccluded bark. Bushes and the pot
    # inhabit separate upright planes. This avoids flattening the purple bucket
    # or the wall onto the soil, or introducing a bright triangular gap at the L.
    bark=[(433,662),(483,681),(486,667),(436,646)]
    side_top=[[401.5,.30,618],[401.5,.30,812],[417,.30,812],[417,.30,618]]
    back_top=[[417,.30,812],[311,.30,812],[311,.30,826.7],[417,.30,826.7]]
    back_end=[[311,.30,812],[282,.30,812],[282,.30,826.7],[311,.30,826.7]]
    back_curve=[[282,.30,812],[275.1,.30,822],[275.1,.30,826.7],[282,.30,826.7]]
    for key,label,plane,repetitions in [
        ('side-bed-top','Tierra de la jardinera lateral',side_top,18),
        ('back-bed-top','Tierra de la jardinera de la calle',back_top,9),
        ('back-bed-top-west','Tierra de la jardinera junto a la entrada',back_end,3),
        ('back-bed-top-tip','Tierra en el remate curvo',back_curve,1)]:
        patch(key,label,5,bark,plane,repeat=(repetitions,3))
    # Avoid double surfaces where the two sides of the L join. The back front
    # face begins precisely at its inner corner, with matching top and bottom.
    curb=[(164,636),(224,639),(224,606),(164,605)]
    for key,label,plane,repetitions in [
        ('side-curb-kitchen','Brocal cerámico de la jardinera lateral',side(401.5,618,812,.018,.30),20),
        ('back-garden-east','Frente de la jardinera de la calle',back(401.5,310,812,.018,.30),8),
        ('back-garden-west','Frente de la jardinera junto a la entrada',back(310,282,812,.018,.30),3),
        ('back-garden-cap','Remate curvo junto a la jamba de la cancela',
            [[282,.018,812],[275.1,.018,822],[275.1,.30,822],[282,.30,812]],2)]:
        patch(key,label,4,curb,plane,repeat=(repetitions,1))
    # The inspected round shrubs can be seen clear of the bucket. Each is
    # projected upright at its observed location above the shared bed top.
    def shrub_mask(frame):
        mask=np.zeros(frame.shape[:2],np.uint8)
        cv2.ellipse(mask,(321,574),(15,12),2,0,360,255,-1,cv2.LINE_AA)
        b,g,r=cv2.split(frame.astype(np.int16))
        mask[(b>115)|(g-r<1)]=0
        return mask
    for key,x in [('corner',391),('tap',347),('gate',302)]:
        shrub=[(304,589),(340,589),(340,560),(304,560)]
        patch('back-shrub-'+key,'Arbusto redondo junto a la celosía',4,
              shrub,back(x+6,x-6,819,.301,.59),base_mask=shrub_mask)
        patch('back-shrub-'+key+'-side','Costado del arbusto junto a la celosía',4,
              shrub,side(x,814.5,823.5,.301,.59),base_mask=shrub_mask)
    # The roof and the dark crown in inspection 67 are partly clipped by its
    # native image edges. Show the complete photographed street trees from
    # the visit, behind the actual boundary, with sky cut at the leaf edges.
    def canopy_mask(frame):
        b,g,r=cv2.split(frame.astype(np.int16))
        leaf=(g>r-3)&((b<g+22)|(b<110))
        twig=(g<122)&(b<117)&(r<130)
        return np.uint8(leaf|twig)*255
    patch('beyond-street-east','Arbolado tras el muro de la jardinera',6,
          [(241,217),(398,225),(398,57),(241,57)],back(472,383,908,.79,4.59),
          include=[[(242,189),(243,166),(259,159),(264,143),(274,144),(272,131),
                    (289,125),(296,118),(303,102),(315,103),(309,83),(321,91),(316,75),
                    (327,79),(330,63),(337,78),(350,64),(362,63),(359,76),(354,84),
                    (367,94),(358,108),(374,114),(376,125),(387,131),(396,147),
                    (388,158),(399,171),(389,188),(398,203),(388,226),(241,223)]],base_mask=canopy_mask)
    patch('beyond-street','Olivo tras la celosía de la entrada',5,
          [(147,294),(331,281),(328,110),(145,114)],back(390,279,906,.72,3.83),
          include=[[(145,202),(150,185),(151,168),(164,153),(170,140),(186,135),
                    (194,128),(204,133),(215,145),(218,132),(222,116),(229,117),
                    (231,140),(243,139),(250,146),(263,139),(274,130),(290,129),
                    (300,139),(313,138),(326,152),(316,169),(325,179),(318,197),
                    (325,213),(320,226),(312,239),(297,247),(282,256),(268,275),
                    (259,284),(242,286),(229,278),(209,289),(181,282),(162,274),(148,261)]],base_mask=canopy_mask)
    def gate_canopy(frame):
        # The top of this specific tree leaves the original phone frame. Only
        # project its recorded branches and trunk. Where the source ends inside
        # a crown, fit a rounded outline inside the captured foliage, feathered
        # with the actual light/dark leaf detail instead of a photograph edge.
        mask=np.zeros(frame.shape[:2],np.uint8)
        outline=np.int32([(96,129),(110,121),(125,111),(146,101),(155,91),
            (170,80),(175,66),(168,51),(171,39),(185,30),(196,27),(210,17),
            (224,13),(239,15),(253,9),(269,10),(282,15),(297,14),(315,21),
            (326,24),(342,35),(349,48),(361,59),(368,69),(374,77),
            (371,102),(376,119),(374,143),(378,160),(373,176),(373,204),
            (371,226),(370,248),(366,273),(353,284),(327,284),(325,258),
            (311,233),(293,218),(269,210),(254,206),(234,211),(215,209),
            (203,202),(207,186),(187,184),(173,169),(156,161),(144,164),
            (130,147),(109,155),(107,146)])
        cv2.fillPoly(mask,[outline],255)
        b,g,r=cv2.split(frame.astype(np.int16))
        shade=np.uint8(np.clip((g+r)/2,0,255))
        grain=cv2.absdiff(shade,cv2.GaussianBlur(shade,(0,0),4))
        yy=np.indices(mask.shape)[0]
        interior=cv2.distanceTransform(mask,cv2.DIST_L2,5)
        green=((g>r+2)&(b<g+20))|((g>r-7)&(g<105)&(b<111)&(r<94))
        trunk=(yy>164)&(r<126)&(g<141)&(b<134)
        silhouette=(interior>8)|((interior>1.3)&(grain>np.maximum(1,10-interior)))
        return np.uint8((green|trunk)&silhouette)*255
    patch('beyond-gate-tree','Árbol de la calle junto a la cancela',4,
          [(95,286),(391,286),(391,5),(95,5)],back(351,207,904,.64,4.78),base_mask=gate_canopy)
    manifest[-1]['repair']='El vídeo muestra el tronco y las ramas; la silueta superior se aproxima dentro del follaje captado.'
    cap.release()
    output = '// Generated by scripts/build_patio_facade.py from the original survey and visit images.\n'
    output += 'window.terracePhotoSurfaces ??= [];\n'
    for entry in manifest:
        output += 'window.terracePhotoSurfaces.push('+json.dumps(entry,ensure_ascii=False,separators=(',',':'))+');\n'
    (ROOT/HOUSE/'floor-model/patio-facade.js').write_text(output,encoding='utf-8')
    return manifest


if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('clip',type=Path)
    args=parser.parse_args()
    print(f'Rectified {len(build(args.clip))} anchored photographs')
