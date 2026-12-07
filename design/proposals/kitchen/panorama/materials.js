"use strict";

const KitchenMaterials = (() => {
  const {screenProgram, sampler, tile, tileLight} = RoomSurfaceGL;
  const {isChecker, singleColor, firstColor, secondColor, wallColor} = KitchenFinishes;
  const offline = location.protocol === "file:";
  const mapVersion = new URL(document.currentScript.src).search;
  const files = new Map(), bundles = new Map(), tiles = new Map();
  let localSphere = Promise.resolve();

  function cached(cache, key, build, limit = 16) {
    if (!cache.has(key)) {
      const job = build();
      cache.set(key, job);
      if (cache.size > limit) cache.delete(cache.keys().next().value);
      job.catch(() => { if (cache.get(key) === job) cache.delete(key); });
    }
    return cache.get(key);
  }
  async function image(url) {
    const img = new Image(); img.src = url; await img.decode(); return img;
  }
  function script(src) {
    return new Promise((resolve,reject) => {
      const node = document.createElement("script"); node.src = src;
      node.onload = () => { node.remove(); resolve(); };
      node.onerror = () => { node.remove(); reject(Error("Falta " + src)); };
      document.head.append(node);
    });
  }
  function sphereName(camera, s) {
    return (s.finish === "modelo" ? "cocina-sin-mesa" : "cocina-fotografica-sin-mesa") +
      (camera === "ventana" ? "-ventana" : "");
  }
  function sphere(camera,s) {
    const name = sphereName(camera,s);
    return cached(files,name,async () => {
      if (!offline) return image(name + ".jpg");
      // Older local panoramas share a single transfer variable. Read them in order.
      const job = localSphere.then(async () => {
        await script(name + ".local.js");
        const src = window.cocina360Jpeg; delete window.cocina360Jpeg;
        return image(src);
      });
      localSphere = job.catch(() => {});
      return job;
    },8);
  }
  const planName = () => "planta-sin-mesa.jpg";
  function map(stem, layer, s) {
    return cached(files,stem + layer, async () => {
      if (offline) {
        await cached(bundles,stem,()=>script("acabados/" + stem + ".local.js" + mapVersion));
        return image(window.kitchenMaps[stem][layer]);
      }
      return image(layer === "base" ? planName(s) : "acabados/" + stem + "-" + layer + ".webp" + mapVersion);
    });
  }
  function material(shape,color,second,bond) {
    return cached(tiles,[shape,color,second,bond].join("/"),()=>tile({shape,color,second,bond}),8);
  }

  const shader = tileLight + `
    uniform sampler2D surfaces, joinery, lightPass, floorTile, wallTile, backsplashTile, backsplashMask;
    uniform vec3 eye, wallPaint, ceilingPaint;
    uniform vec2 floorRepeat, wallRepeat;
    uniform bool planView, customFloor, customWall, paintedWall, clearGlass, customBacksplash;
    uniform int cabinet, wood;
    // Intersect a ray with the six segments of the blueprint's L-shaped interior.
    void wallHit(float pos, vec2 bounds, bool xPlane, vec3 ray, inout float nearest, inout vec2 wallUV) {
      float delta = xPlane ? ray.x : ray.y;
      if (abs(delta) < 0.00001) return;
      float t = (pos - (xPlane ? eye.x : eye.y)) / delta;
      vec3 p = eye + ray*t;
      float along = xPlane ? p.y : p.x;
      if (t > 0. && t < nearest && along >= bounds.x-.002 && along <= bounds.y+.002) {
        nearest = t; wallUV = vec2(along, -p.z);
      }
    }
    vec3 finishedSurface(vec2 uv, vec3 base) {
      vec3 original = base;
      vec3 m = texture2D(surfaces,uv).rgb, j = texture2D(joinery,uv).rgb;
      vec3 light = texture2D(lightPass,uv).rgb;
      float luma = dot(light,vec3(.2126,.7152,.0722));
      float lon = (uv.x-.5)*2.*pi, lat=(.5-uv.y)*pi;
      vec3 ray=vec3(sin(lon)*cos(lat),cos(lon)*cos(lat),sin(lat));
      if (customFloor && m.r>.001) {
        vec2 point = planView ? vec2((uv.x-.5)*5.75/1.38,(.5-uv.y)*5.75)
                              : eye.xy + ray.xy*((.0028-eye.z)/min(ray.z,-.00001));
        base = mix(base,litClay(texture2D(floorTile,point/floorRepeat).rgb,luma),m.r);
      }
      if ((customWall || customBacksplash || paintedWall) && m.g>.001 && !planView) {
        float nearest=1000.; vec2 p=vec2(0.);
        wallHit(-1.61,vec2(-2.465,2.465),true,ray,nearest,p);
        wallHit(1.61,vec2(-1.165,2.465),true,ray,nearest,p);
        wallHit(.21,vec2(-2.465,-1.165),true,ray,nearest,p);
        wallHit(-2.465,vec2(-1.61,.21),false,ray,nearest,p);
        wallHit(-1.165,vec2(.21,1.61),false,ray,nearest,p);
        wallHit(2.465,vec2(-1.61,1.61),false,ray,nearest,p);
        vec3 hit = eye + nearest*ray;
        // All finishes share the pixel: each contributes its visible fraction once.
        float band = customBacksplash ? min(texture2D(backsplashMask,uv).r,m.g) : 0.;
        if (band>0.) {
          float along = abs(hit.x+1.61)<.003 ? hit.y-2.465 : hit.x+1.61;
          vec2 coords = vec2(along,1.48-hit.z)/.60;
          base += band*(litClay(texture2D(backsplashTile,coords).rgb,luma)-original);
        }
        float remainingWall = m.g-band;
        if (paintedWall) {
          // The clay light pass uses a 50% diffuse wall. Raise its reflectance for plaster.
          base += remainingWall*(min(1.,luma*1.16)*wallPaint-original);
        } else if (customWall) {
          base += remainingWall*(litClay(texture2D(wallTile,p/wallRepeat).rgb,luma)-original);
        }
      }
      if (m.b>.001) base+=m.b*(luma*ceilingPaint-original);
      if (cabinet==1) base*=mix(vec3(1.),vec3(1.018,.957,.892),min(1.,j.r*2.));
      if (cabinet==2) base*=mix(vec3(1.),vec3(.805,.705,.598),clamp(j.r*2.-1.,0.,1.));
      if (wood>0 && j.g>.001) {
        vec3 finish=vec3(luma);
        float grain=dot(base,vec3(.2126,.7152,.0722));
        if (wood==1) finish=mix(vec3(grain)*vec3(1.1,.94,.75),vec3(luma)*vec3(.86,.74,.60),.62);
        if (wood==2) finish=vec3(grain)*vec3(.85,.65,.52);
        base=mix(base,finish,j.g);
      }
      if (clearGlass) base=mix(base,light,j.b);
      return base;
    }`;

  function painter(gl, program, draw, plan) {
    const loc = name => gl.getUniformLocation(program,name);
    const setSurface=sampler(gl,program,"surfaces",1,false), setJoinery=sampler(gl,program,"joinery",2,false);
    const setLight=sampler(gl,program,"lightPass",3,false), setFloor=sampler(gl,program,"floorTile",4,true);
    const setWall=sampler(gl,program,"wallTile",5,true), setBacksplash=sampler(gl,program,"backsplashTile",6,true);
    const setMask=sampler(gl,program,"backsplashMask",7,false,gl.LUMINANCE);
    let version = 0, uploaded = "", lastFloor, lastWall, lastBacksplash, lastMask;
    return async (s, camera, setBase) => {
      const ticket = ++version, stem = (plan ? "planta" : camera === "ventana" ? "ventana" : "pano") + "-sin";
      const checker=isChecker(s), first=checker?firstColor(s):singleColor(s), second=checker?secondColor(s):null;
      const wall=wallColor(s);
      const replaceFloor=s.floorShape!=="cuadrado" || first!=="T2" || second!=="1A";
      const replaceWall=!plan && s.wallTiled && (s.wallShape!=="ta030" || wall!=="1A" || s.wallPattern!=="vertical");
      const customBacksplash=!plan && s.backsplash!=="wall";
      const [m,j,l,f,w,b,backsplash,mask] = await Promise.all([
        ...["surfaces","joinery","light"].map(k=>map(stem,k,s)),
        replaceFloor && material(s.floorShape,first,second,"vertical"),
        replaceWall && material(s.wallShape,wall,null,s.wallPattern),
        plan ? map(stem,"base",s) : sphere(camera,s),
        customBacksplash && cached(tiles,"salpicadero/"+s.backsplash,()=>KitchenFinishes.backsplashTexture(s.backsplash)),
        customBacksplash && map(stem,"backsplash",s)
      ]);
      if (ticket!==version) return false;
      setBase(b);
      if (uploaded!==stem) {setSurface(m); setJoinery(j); setLight(l); uploaded=stem;}
      if (f && f!==lastFloor) {setFloor(f.image); gl.uniform2fv(loc("floorRepeat"),f.metres); lastFloor=f;}
      if (w && w!==lastWall) {setWall(w.image); gl.uniform2fv(loc("wallRepeat"),w.metres); lastWall=w;}
      if (backsplash && backsplash!==lastBacksplash) {setBacksplash(backsplash); lastBacksplash=backsplash;}
      if (mask && mask!==lastMask) {setMask(mask); lastMask=mask;}
      gl.uniform3fv(loc("eye"),camera==="ventana"?[.44,2.02,1.55]:[-.04,-.74,1.55]);
      for (const [uniform,tone] of [["ceilingPaint",s.ceiling],["wallPaint",s.walls]]) {
        const {rgb}=RoomPaint.tones.get(tone);
        gl.uniform3fv(loc(uniform),rgb.map(channel=>channel/rgb[0]));
      }
      for (const [key,value] of Object.entries({planView:plan, customFloor:replaceFloor,customWall:replaceWall,
        paintedWall:!s.wallTiled,customBacksplash,
        clearGlass:s.glass==="transparente",
        cabinet:["blanco","calido","bicolor"].indexOf(s.paint),wood:["miel","claro","nogal","blanca"].indexOf(s.wood)}))
        gl.uniform1i(loc(key),Number(value));
      draw(); return true;
    };
  }
  function fixedView(canvas, options) {
    const plan = !options;
    const gl=canvas.getContext("webgl",{alpha:false,antialias:false,depth:false,preserveDrawingBuffer:true});
    if (!gl) return null;
    const projection = plan ? "vec2 point=uv;" : `
      vec2 xy=(uv*2.-1.)*vec2(${options.width},-${options.height});
      vec3 r=normalize(vec3(xy,1.)); float a=${options.pitch.toFixed(7)}, b=${options.yaw.toFixed(7)};
      float h=r.y*cos(a)+r.z*sin(a), f=r.z*cos(a)-r.y*sin(a);
      vec2 point=vec2(fract(.5+(atan(r.x,f)+b)/(2.*pi)),.5-asin(clamp(h,-1.,1.))/pi);`;
    const program=screenProgram(gl,'precision highp float; varying vec2 uv; const float pi=3.14159265359; uniform sampler2D baseImage;'+shader+
      'void main(){'+projection+'gl_FragColor=vec4(finishedSurface(point,texture2D(baseImage,point).rgb),1.);}');
    const setBase=sampler(gl,program,"baseImage",0,false);
    const apply=painter(gl,program,()=>{gl.viewport(0,0,canvas.width,canvas.height); gl.drawArrays(gl.TRIANGLES,0,3);},plan);
    let lastImage;
    return (state,camera)=>apply(state,camera,img=>{if(img!==lastImage){setBase(img);lastImage=img;}});
  }
  return {shader, painter, fixedView, sphere, sphereName, planName};
})();
