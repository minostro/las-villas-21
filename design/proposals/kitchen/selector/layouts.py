"""Project TERRA tile layouts onto the photographed wall and floor planes."""
import numpy as np
from PIL import Image, ImageFilter


def projection(points, x, y):
    """Fit a homography from photographed joints to coordinates in tile units."""
    matrix, target = [], []
    for px, py, u, v in points:
        matrix.extend([[px,py,1,0,0,0,-u*px,-u*py],[0,0,0,px,py,1,-v*px,-v*py]])
        target.extend([u,v])
    a,b,c,d,e,f,g,h = np.linalg.lstsq(matrix,target,rcond=None)[0]
    scale = g*x+h*y+1
    return (a*x+b*y+c)/scale, (d*x+e*y+f)/scale


def floor_coordinates(shape, y_start):
    # The source checkerboard has 15 cm sides. Joint measurements were made
    # on the 1.5x crop starting at (500, 800) in the source image.
    crop_points = [(547,146,0,0),(757,258,3,0),(843,300,4,0),(184,424,0,6),
                   (583,313,2,2),(526,365,2,3),(713,306,3,1),(455,314,1,3)]
    points = [(500+cx/1.5,800+cy/1.5,u,v) for cx,cy,u,v in crop_points]
    y,x = np.indices(shape,dtype="float32")
    return projection(points,x,y+y_start)


def wall_coverage(old_wall):
    faces = Image.fromarray(np.uint8(np.clip((old_wall-0.09)/0.58,0,1)*255))
    faces = faces.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.MinFilter(7))
    weight = np.asarray(faces.filter(ImageFilter.GaussianBlur(0.55)),dtype="float32")/255
    return weight


def wall_coordinates(shape):
    y,x = np.indices(shape,dtype="float32")
    # Coordinates are in 5 cm units, measured from the existing vertical TA030.
    left = [(365,561,0,0),(372,627,0,3),(639,526,18,0),(642,575,18,3)]
    right = [(1208,231,0,0),(1390,201,10,0),(1412,198,11,0),
             (1198,359,0,6),(1370,354,10,6),(1392,352,11,6)]
    lu,lv = projection(left,x,y)
    ru,rv = projection(right,x,y)
    # Share a horizontal course at the internal corner on the two wall faces.
    seam_x,seam_y = 876,555
    rv += lv[seam_y,seam_x] - rv[seam_y,seam_x]
    u = np.where(x < seam_x,lu,ru)
    v = np.where(x < seam_x,lv,rv)
    return u,v


def wall_layouts(rgb, old_wall, ratios):
    """Rebuild the exposed wall faces, including the previous grout joints."""
    # The colour mask from the red study selects tile faces. Close its thin
    # gaps to include old grout while preserving the outlines of the fixtures.
    weight = wall_coverage(old_wall)
    median = Image.fromarray(rgb.astype("uint8")).filter(ImageFilter.MedianFilter(7))
    bare = np.asarray(median,dtype="float32")
    u,v = wall_coordinates(weight.shape)
    vertical_distance = abs((v+0.5)%1-0.5)*5
    grout = bare * [0.48,0.49,0.52] + [104,98,90]
    for pattern in ("horizontal","trabada"):
        row = np.floor(v)
        offset = 1.5*(row%2) if pattern=="trabada" else 0
        column = np.floor((u+offset)/3)
        horizontal_distance = abs((u+offset+1.5)%3-1.5)*5
        distance = np.minimum(horizontal_distance,vertical_distance)
        joint = np.clip((0.26-distance)/0.20,0,1)[:,:,None]
        # Modest variation between hand-formed pieces remains fixed across colours.
        variation = 1 + 0.014*np.sin(column*23.4+row*13.7)
        tile = bare*variation[:,:,None]
        yield pattern, {code: (((tile*ratio*(1-joint)+grout*joint)-rgb) *
                               weight[:,:,None]).astype("float32") for code,ratio in ratios.items()}


def blur_gray(field, radius):
    image = Image.fromarray(np.uint8(np.clip(field,0,1)*255))
    return np.asarray(image.filter(ImageFilter.GaussianBlur(radius)),dtype="float32")/255


def floor_light(mask, reference_light):
    # Measure broad shadows from the earlier single-colour floor study.
    # Its low-frequency light field contains no checkerboard or new grout.
    exposure = reference_light / np.median(reference_light[mask>0.95])
    support = blur_gray(mask,7)
    exposure = (blur_gray(np.clip(exposure/1.4,0,1)*mask,7)*1.4 /
                np.maximum(support,1/255))
    return np.where(support>0.08,np.clip(exposure,0.42,1.18),1)[:,:,None]


def checker_coverage(u, v):
    """Cover subpixel checker boundaries continuously in the camera plane."""
    uy,ux = np.gradient(u)
    vy,vx = np.gradient(v)
    samples = np.zeros_like(u, dtype="float32")
    for x in (-.375,-.125,.125,.375):
        for y in (-.375,-.125,.125,.375):
            cell = np.floor(u+x*ux+y*uy) + np.floor(v+x*vx+y*vy)
            samples += cell % 2
    return samples/16


def sample_bilinear(image, x, y):
    """Sample a material photo at fractional texel coordinates."""
    x = np.clip(x,0,image.shape[1]-1)
    y = np.clip(y,0,image.shape[0]-1)
    ix,iy = x.astype(int),y.astype(int)
    jx,jy = np.minimum(ix+1,image.shape[1]-1),np.minimum(iy+1,image.shape[0]-1)
    fx,fy = x-ix,y-iy
    if image.ndim == 3:
        fx,fy = fx[:,:,None],fy[:,:,None]
    return (image[iy,ix]*(1-fx)+image[iy,jx]*fx)*(1-fy)+(image[jy,ix]*(1-fx)+image[jy,jx]*fx)*fy


def square_floors(rgb, mask, exposure, uv, targets):
    u,v = uv
    distance = 15*np.minimum(abs((u+0.5)%1-0.5),abs((v+0.5)%1-0.5))
    face = np.clip((distance-0.06)/0.21,0,1)[:,:,None]
    variation = 1+0.035*np.sin(np.floor(u)*17.3+np.floor(v)*23.7)
    result = {}
    for code, target in targets.items():
        tile = target*variation[:,:,None]
        finish = (tile*face+[195,177,157]*(1-face))*exposure
        result[code] = ((finish-rgb)*mask[:,:,None]).astype("float32")
    return result


def hex_floors(rgb, mask, exposure, uv, samples, directory):
    # TA018 is 15 cm across the flats and 17 cm point-to-point.
    u,v = uv
    px,py = u*15,v*15
    width,height = 15.3,17.3  # include the joint
    row0 = np.rint(py/(height*0.75)).astype("int32")
    closest = np.full(mask.shape,np.inf)
    for row in (row0-1,row0,row0+1):
        col = np.rint(px/width-(row%2)/2).astype("int32")
        dx = px - width*(col+(row%2)/2)
        dy = py - height*0.75*row
        # The nearest hex centre in the regular (unprojected) lattice.
        distance = (dx/width)**2 + (dy/height*2/np.sqrt(3))**2
        choose = distance<closest
        if np.all(np.isinf(closest)):
            local_x,local_y,serial = dx,dy,col*7+row*11
        else:
            local_x = np.where(choose,dx,local_x)
            local_y = np.where(choose,dy,local_y)
            serial = np.where(choose,col*7+row*11,serial)
        closest = np.minimum(closest,distance)
    edge = np.minimum(width/2-abs(local_x),
                      (height/2-abs(local_y)-height/(2*width)*abs(local_x))*0.866)
    face = np.clip((edge-0.06)/0.21,0,1)[:,:,None]
    # Four complete tiles on the manufacturer's TA018 photographed sample sheet.
    centers = np.array([[164,94],[99,207],[164,320],[263,208]],dtype="float32")/420
    center = centers[serial%len(centers)]
    turn = np.where(serial%3==0,-1,1)
    tx = center[:,:,0]+turn*local_x/width*0.294
    ty = center[:,:,1]+turn*local_y/height*0.333
    result = {}
    for code in samples:
        path = directory/(code+"-ta018-official.webp")
        source = np.asarray(Image.open(path).convert("RGB").resize((640,640),Image.Resampling.LANCZOS))
        # Bilinear sampling prevents aliasing in the fine Flow veins.
        sx,sy = np.clip(tx*639,0,638.99),np.clip(ty*639,0,638.99)
        ix,iy = sx.astype(int),sy.astype(int)
        fx,fy = (sx-ix)[:,:,None],(sy-iy)[:,:,None]
        tile = ((source[iy,ix]*(1-fx)+source[iy,ix+1]*fx)*(1-fy)
                +(source[iy+1,ix]*(1-fx)+source[iy+1,ix+1]*fx)*fy)
        reference = np.mean(tile[mask>0.9],axis=0)
        tile *= samples[code]/reference * ([175,147,124]/samples["1A"])
        finish = (tile*face+[195,177,157]*(1-face))*exposure
        result[code] = ((finish-rgb)*mask[:,:,None]).astype("float32")
    return result
