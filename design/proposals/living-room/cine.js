"use strict";

(() => {
  const el = key => document.getElementById("cine-" + key);
  const {tvBay:bay, mantel, centreY, cinema:{cabinet, sofa, cameras}} = window.salonFireplace;
  const centre = centreY + (mantel.width + bay.width)/2;
  const {state, listen, showMedia} = window.salonCinema;
  const canvas = el("canvas"), ctx = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height;
  const cm = n => n.toLocaleString("es-ES",{maximumFractionDigits:1}) + " cm";
  const metres = n => (n/100).toFixed(2).replace(".", ",") + " m";
  // TK705i, 16:9, optical throw ratio 1.0–1.3. Level tabletop, no keystone.
  const lens = 210, zoom = 1.3;
  let view = "sofa", diagonal = 80, height = cabinet.heights[0];

  function dimensions() {
    const w = diagonal * 2.54 * 16/Math.hypot(16,9), h = w*9/16;
    const bottom = el("bottom").valueAsNumber;
    const base = el("base").valueAsNumber;
    const top = bottom+h, gap = bottom-height;
    return {w,h,bottom,top,gap,base,above:(base || 0)+bay.height-top};
  }

  function buttons(key, choices, unit, select) {
    for (const n of choices) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = n + unit;
      button.value = n;
      button.onclick = () => { select(n); update(); };
      el(key).append(button);
    }
  }
  buttons("sizes", [75,80,85,90], "″", n => diagonal=n);
  buttons("cabinets", cabinet.heights, " cm", n => height=n);
  el("bay").textContent = bay.width+" × "+cm(bay.height);

  function describe({w,h,bottom,top,gap,base,above}) {
    for (const [key,n] of [["sizes",diagonal],["cabinets",height]]) {
      for (const btn of el(key).children) btn.setAttribute("aria-pressed", +btn.value === n);
    }
    document.querySelectorAll("[data-cine-view]").forEach(btn => {
      btn.setAttribute("aria-pressed", btn.dataset.cineView === view);
    });
    el("image").textContent = cm(w)+" × "+cm(h)+" · "+cm((bay.width-w)/2)+" a cada lado";
    el("size").textContent = cabinet.width+" × "+cm(cabinet.depth)+" · ancho y fondo";
    el("height").value = cm(bottom);
    el("gap").textContent = gap<0 ? "El mueble invade "+cm(-gap)+" de la imagen" :
      gap===0 ? "Sin margen sobre el mueble" : cm(gap)+" libres sobre el mueble";
    const unknown = Number.isNaN(base);
    const prefix = unknown ? "Si el hueco empieza en el suelo, " : "Con el inicio a "+cm(base)+", ";
    el("limit").textContent = !el("base").validity.valid ? "Introduce una cota de 0 a 115 cm o déjala vacía." :
      "Borde superior a "+cm(top)+". "+prefix+(base > bottom ?
        "la imagen empieza "+cm(base-bottom)+" por debajo del hueco." :
        above<0 ? "la imagen sobresale "+cm(-above)+" por arriba." : "quedan "+cm(above)+" arriba.");
    el("fit").dataset.fit = gap<=0 || above<0 || base>bottom || !el("base").validity.valid ? "no" : "si";
    el("throw").textContent = "Para "+diagonal+"″, la distancia de la lente a la pared es de "+metres(w)+" a "+metres(w*zoom)+
      ". Proponemos un soporte móvil con la lente centrada a "+metres(lens)+" de la pared y a "+cm(bottom)+
      " del suelo. Desde el frente del sofá ("+metres(sofa.centreFromWall-sofa.depth/2)+" en el modelo), el zoom óptico daría al menos "+
      metres((sofa.centreFromWall-sofa.depth/2)/zoom)+" de ancho.";
    const photo = view==="foto";
    canvas.hidden = photo;
    el("source").hidden = !photo;
    el("on").parentElement.hidden = photo || view==="alzado";
    el("export").hidden = photo;
    el("plan").textContent = view==="planta" ? "Ver desde el sofá" : "Ver el haz en planta";
    const captions = {
      sofa:"Simulación desde el sofá · Pared lisa tras retirar la librería. El soporte se muestra en planta.",
      detalle:"Simulación frontal sin la librería · Mueble de roble a "+cm((bay.width-cabinet.width)/2)+" de cada extremo del hueco.",
      alzado:"Alzado a escala · Las líneas discontinuas marcan el hueco. El origen de la medida vertical se ajusta desde el suelo.",
      planta:"Planta orientativa · La pared de la chimenea queda arriba y el porche a la izquierda.",
      foto:"Foto de inspección · Estado original de la librería y el televisor. Los ajustes solo afectan a la propuesta."
    };
    el("caption").textContent = captions[view];
    canvas.setAttribute("aria-label",captions[view]+" "+el("gap").textContent+". "+el("limit").textContent);
  }

  function layer(w=W,h=H) {
    const c = document.createElement("canvas");
    c.width=w; c.height=h;
    return c.getContext("2d",{willReadFrequently:true});
  }

  // A fixed test image, so that every comparison has exactly the same crop.
  function seascape() {
    const c = layer(960,540);
    let seed=326;
    const rnd=()=> (seed=seed*16807%2147483647)/2147483647;
    function wash(y,end,colors) {
      const g=c.createLinearGradient(0,y,0,end);
      colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
      c.fillStyle=g; c.fillRect(0,y,960,end-y);
    }
    wash(0,314,["#426b86","#b1b9b4","#f9bc87","#ffd994"]);
    const halo=c.createRadialGradient(634,211,45,634,211,247);
    halo.addColorStop(0,"#fff5bfa6"); halo.addColorStop(1,"#ffb65000");
    c.fillStyle=halo; c.fillRect(320,0,640,314);
    c.fillStyle="#fff7cb"; c.beginPath(); c.arc(634,211,51,0,Math.PI*2); c.fill();
    wash(314,540,["#e0c49f","#658e93","#185362","#103548"]);
    for (let i=0;i<2200;i++) {
      const y=rnd()*226, x=rnd()*960;
      c.fillStyle = Math.abs(x-634)<rnd()*(60+y*.65) ? "#ffd996b0" : "#fff2df30";
      c.fillRect(x,y+314,rnd()*(5+y*.12),rnd()*2);
    }
    function cape(color,base,points) {
      c.fillStyle=color; c.beginPath(); c.moveTo(points[0][0],base);
      for(let i=1;i<points.length;i++) {
        const [x,y]=points[i-1], [u,v]=points[i];
        for(let j=0;j<u-x;j+=2) c.lineTo(x+j,y+(v-y)*j/(u-x)+rnd()*4);
      }
      c.lineTo(points.at(-1)[0],base); c.fill();
    }
    cape("#a8897e",314,[[0,210],[240,236],[319,214],[373,255],[450,267],[524,302],[605,313]]);
    cape("#657580",320,[[0,114],[95,138],[181,213],[282,236],[345,288],[476,319]]);
    cape("#37596b",338,[[687,337],[752,304],[780,281],[820,271],[870,220],[960,189]]);
    cape("#183e4e",354,[[0,180],[68,209],[109,260],[153,273],[171,319],[306,352]]);
    cape("#103846",389,[[794,388],[871,346],[903,307],[960,288]]);
    c.fillStyle="#fff4d2"; c.beginPath(); c.moveTo(540,311); c.lineTo(540,411);
    c.lineTo(489,414); c.quadraticCurveTo(521,380,540,311); c.fill();
    c.beginPath(); c.moveTo(546,333); c.lineTo(577,411); c.lineTo(546,410); c.fill();
    c.fillStyle="#183848"; c.beginPath(); c.moveTo(480,420); c.lineTo(584,416);
    c.lineTo(568,428); c.lineTo(491,428); c.fill();
    for(let i=0;i<95;i++) {
      c.fillStyle="#ffe4b535"; c.fillRect(513+rnd()*48,430+rnd()*70,18*rnd(),1.5);
    }
    return c.canvas;
  }

  const sample=seascape();
  const projection=layer();
  const offline = new Map();
  function localBundle(stem) {
    window.salonCinemaMedia ??= {};
    if (!offline.has(stem)) {
      const script = document.createElement("script");
      script.src = "panorama/cine/"+stem+".local.js";
      offline.set(stem,new Promise((resolve,reject)=>{
        script.onload=()=>{script.remove(); resolve();};
        script.onerror=()=>{script.remove(); offline.delete(stem); reject(Error("Falta "+stem));};
        document.head.append(script);
      }));
    }
    return offline.get(stem);
  }
  async function load(path) {
    const img=new Image();
    img.src=window.salonCinemaMedia?.[path] ?? "panorama/cine/"+path;
    await img.decode();
    return img;
  }
  // Intersect rays from the level camera with the same floor as the panorama.
  function floorMap(cam) {
    const x=cam.distance-280, y=cam.centreY, z=cam.eye-.37, f=W*cam.distance/cam.span;
    return [0,-2*x/H,x+2*z*f/H,-2*z/H,-2*y/H,y+z*W/H,0,-2/H];
  }
  async function background(stem,cam,{floor,paint,light}) {
    if (location.protocol==="file:") await localBundle(stem);
    const [room,mask,texture]=await Promise.all([
      load(stem+(light==="neutra"?"-neutra":"")+".jpg"),load(stem+".mask.png"),
      floor.active && HouseRender.material(floor)
    ]);
    const scene=layer(), matte=layer();
    scene.drawImage(room,0,0);
    matte.drawImage(mask,0,0);
    const photo=scene.getImageData(0,0,W,H), coverage=matte.getImageData(0,0,W,H);
    const rgb=photo.data, m=coverage.data;
    const neutral=light==="neutra";
    const wall=RoomPaint.tones.get(paint.walls).rgb;
    const ceiling=RoomPaint.tones.get(paint.ceiling).rgb;
    const reference=neutral ? [244,244,244] : [239,233,221];
    const tiles=texture && matte.createImageData(W,H);
    for(let i=0;i<m.length;i+=4) {
      const luma=rgb[i]*.299+rgb[i+1]*.587+rgb[i+2]*.114;
      if (tiles && m[i]) {
        tiles.data[i]=luma*128/(neutral?190:175);
        tiles.data[i+3]=m[i];
      }
      // R floor, G plaster, B ceiling. Preserve shadows and edge coverage.
      if (m[i+1] || m[i+2]) {
        for(let k=0;k<3;k++) {
          const base=neutral ? luma : rgb[i+k];
          rgb[i+k]+=((base*wall[k]/reference[k]-rgb[i+k])*m[i+1]+
            (base*ceiling[k]/244-rgb[i+k])*m[i+2])/255;
        }
      }
      m[i+3]=m[i+1];
    }
    scene.putImageData(photo,0,0);
    if (tiles) {
      matte.putImageData(tiles,0,0);
      HouseRender.photographicPlane(matte.canvas,0,0,floorMap(cam))(scene,texture);
    }
    matte.putImageData(coverage,0,0);
    return {room:scene.canvas,wall:matte.canvas};
  }

  function perspective({room,wall},cam,{w,h,top,gap}) {
    ctx.drawImage(room,0,0);
    if (!el("on").checked) return;
    const scale=W/cam.span;
    const left=W/2+(centre-cam.centreY-w/2)*scale, y=H/2+(cam.eye-top)*scale;
    projection.clearRect(0,0,W,H);
    projection.save();
    // The bottom ray is horizontal. A cabinet above it intercepts additional
    // light at its front edge, 3.2 cm of skirting plus the cabinet depth.
    const shadow=Math.max(0,-gap)*lens/(lens-cabinet.depth-3.2);
    projection.beginPath();
    projection.rect(left,y,w*scale,(h-shadow)*scale);
    projection.clip();
    projection.drawImage(sample,left,y,w*scale,h*scale);
    projection.globalCompositeOperation="destination-in";
    projection.drawImage(wall,0,0);
    projection.restore();
    ctx.save();
    ctx.globalAlpha=.87;
    ctx.drawImage(projection.canvas,0,0);
    ctx.restore();
  }

  function elevation({w,h,bottom,top,gap,base}) {
    const start=base || 0, known=Number.isFinite(base);
    const s=625/Math.max(start+bay.height,top), centreX=620, floor=761;
    const x=u=>centreX+u*s, y=z=>floor-z*s;
    const left=x(-bay.width/2), right=x(bay.width/2);
    const ink="#293b39", clay="#864631", paper="#faf8f2";
    ctx.save();
    function label(str,u,v,size=28,color=ink) {
      ctx.fillStyle=color; ctx.font=size+"px system-ui"; ctx.textAlign="center";
      ctx.fillText(str,u,v);
    }
    function dimension(a,b,c,d) {
      const t=a===c?10:0, r=b===d?10:0;
      ctx.beginPath(); ctx.moveTo(a,b); ctx.lineTo(c,d);
      ctx.moveTo(a-t,b-r); ctx.lineTo(a+t,b+r);
      ctx.moveTo(c-t,d-r); ctx.lineTo(c+t,d+r);
      ctx.stroke();
    }
    ctx.fillStyle=paper; ctx.fillRect(0,0,W,H);
    ctx.lineWidth=2; ctx.strokeStyle=ink;
    dimension(left,84,right,84);
    label("Hueco de "+cm(bay.width),centreX,60,32);
    dimension(left-30,y(start),left-30,y(start+bay.height));
    label(cm(bay.height),left-113,y(start+bay.height/2)+8);
    ctx.fillStyle="#e9e5db"; ctx.fillRect(left,y(start+bay.height),bay.width*s,bay.height*s);
    ctx.fillStyle="#416565";ctx.fillRect(x(-w/2),y(top),w*s,h*s);
    label(diagonal+"″",centreX,y(top-h/2)-6,62,paper);
    label(cm(w)+" × "+cm(h),centreX,y(top-h/2)+40,28,paper);
    const a=x(-cabinet.width/2), b=x(cabinet.width/2);
    ctx.fillStyle="#75472d"; ctx.fillRect(a+18,y(height),b-a-36,height*s);
    ctx.fillStyle="#cf955e"; ctx.fillRect(a,y(height),b-a,(height-6)*s);
    ctx.fillStyle="#935d36";
    for(let i=0;i<24;i++) ctx.fillRect(x(cabinet.width*(i-12)/72),y(height)+6,4,(height-6)*s-12);
    label(cm(cabinet.width),x(-cabinet.width/3),y(height/2)+2,26,"#382616");
    if(gap<0) {
      ctx.fillStyle="#ac3728cf"; ctx.fillRect(x(-w/2),y(height),w*s,-gap*s);
    }
    ctx.setLineDash([10,8]);
    ctx.strokeRect(left,y(start+bay.height),bay.width*s,bay.height*s);
    ctx.setLineDash([]);
    dimension(left-30,floor,right+45,floor);
    dimension(right+30,floor,right+30,y(bottom));
    label(known ? "Inicio del hueco a "+cm(base)+" del suelo" : "Inicio sin medir · Se ilustra desde el suelo",centreX,836,30,clay);
    const col=1330;
    for(const [i,[key,value]] of [
      ["Borde superior",cm(top)], ["Borde inferior",cm(bottom)],
      ["Altura del mueble",cm(height)], [gap<0?"Solape":"Espacio libre",cm(Math.abs(gap))]
    ].entries()) {
      label(key,col,193+150*i,29);
      label(value,col,258+150*i,48,i===3?clay:ink);
    }
    ctx.restore();
  }

  function plan({w,bottom,gap}) {
    const on=el("on").checked;
    const s=1.29, x=y=>70+(331.5-y)*s, y=d=>90+d*s;
    const axis=x(centre), ink="#273a36", clay="#884931", chalk="#faf8f2", gold="#d59536";
    function block(cx,cy,width,depth,fill,stroke,r=0) {
      ctx.beginPath();
      ctx.roundRect(cx-width/2,cy-depth/2,width,depth,r);
      ctx.fillStyle=fill; ctx.fill();
      if (stroke) {ctx.strokeStyle=stroke; ctx.lineWidth=2; ctx.stroke();}
    }
    function text(str,u,v,size,color=ink,centered=false) {
      ctx.fillStyle=color;
      ctx.textAlign=centered ? "center" : "left";
      ctx.font=size+"px "+(size>42 ? "Georgia" : "system-ui");
      ctx.fillText(str,u,v);
    }
    function line(a,b,c,d,color,t=2) {
      ctx.strokeStyle=color; ctx.lineWidth=t;
      ctx.beginPath(); ctx.moveTo(a,b); ctx.lineTo(c,d); ctx.stroke();
    }
    ctx.save();
    ctx.fillStyle=chalk; ctx.fillRect(0,0,W,H);
    const end=x(-162);
    ctx.fillStyle="#efece3"; ctx.fillRect(x(331.5),y(0),end-70,s*560);
    for (const d of [0,560]) line(65,y(d),end,y(d),ink,9);
    line(70,y(0),70,y(560),"#829e9c",6);
    text("Hueco de "+cm(bay.width),axis,55,26,ink,true);
    text("Chimenea",x(centreY),55,26,ink,true);
    block(x(centreY),y(mantel.depth/2),mantel.width*s,mantel.depth*s,"#d7cbb9",ink);
    block(x(centreY),y(12),123*s,24*s,"#847665");
    block(axis,y(cabinet.depth/2+3.2),cabinet.width*s,cabinet.depth*s,"#d19a63",clay);
    text("Roble",axis,y(27),22,ink,true);
    block(x(sofa.centreY),y(sofa.centreFromWall),sofa.width*s,sofa.depth*s,"#d7ccbd","#9b9080",24);
    for (const seat of [-1,0,1]) {
      block(x(sofa.centreY+seat*92),y(498),90*s,65*s,"#f6f2ea","#b2a895",14);
    }
    text("Sofá",x(sofa.centreY),y(504),27,ink,true);
    block(x(59),y(327),156*s,64*s,"#deb78f","#a37550",8);
    text("Mesa",x(59),y(334),24,ink,true);
    if (state.layout==="con") {
      for(const [pos,d] of [[-106,221],[-108,328]]) block(x(pos),y(d),112,112,"#a5a07b","#858263",56);
    }
    text("Porche",128,606,24,"#466862");
    text("Hacia el comedor →",end-251,865,23);
    ctx.setLineDash([9,9]);
    line(axis,y(0),axis,y(458),clay);
    ctx.setLineDash([]);
    if(on) {
      ctx.fillStyle=gap<=0?"#c061444a":"#f5bd4a66";
      ctx.beginPath(); ctx.moveTo(axis,y(lens)); ctx.lineTo(axis-w*s/2,y(0));
      ctx.lineTo(axis+w*s/2,y(0)); ctx.fill();
      line(axis-w*s/2,y(0),axis+w*s/2,y(0),gap<=0?clay:gold,10);
    }
    block(axis,y(lens+12.5),44*s,40*s,"#c1b099",ink,8);
    block(axis,y(lens+12.5),23*s,25*s,ink,null,4);
    block(axis,y(lens),18,9,gold,null,4);
    line(365,y(0),365,y(lens),clay);
    for(const d of [0,lens]) line(355,y(d),375,y(d),clay);
    text(metres(lens),385,y(115),27,clay);
    text("Soporte móvil",axis+57,y(lens+21),25);
    line(755,77,755,825,"#d6cdbd");
    const col=815;
    text("SALÓN   /   BENQ TK705i",col,117,24,clay);
    text("Proyección de "+diagonal+"″",col,202,58);
    text("Lente centrada en el hueco",col,295,34);
    text(cm(bay.width/2)+" desde el lado del porche",col,345,28);
    text(cm(bottom)+" de altura sobre el suelo",col,390,28);
    text("Distancia de la lente a la pared",col,477,34);
    text(metres(w)+" – "+metres(w*zoom)+" con zoom óptico",col,527,28);
    text("Desde el sofá",col,618,34);
    text("El asiento más próximo al porche",col,668,28);
    text("queda mejor alineado con la imagen.",col,711,28);
    text("Cotas del salón estimadas salvo el hueco.",col,808,24,clay);
    ctx.restore();
  }

  let currentKey, ready, revision=0;
  async function update() {
    const ticket=++revision, dims=dimensions();
    describe(dims);
    el("load").hidden=true;
    el("export").disabled=true;
    el("enlarge").disabled=view!=="foto";
    if(view==="foto") return;
    if(view==="planta") plan(dims);
    else if(view==="alzado") elevation(dims);
    else {
      const cam=cameras[view];
      const stem="cine-"+view+"-"+height+(view==="sofa" && state.layout==="sin" ? "-sin" : "");
      const key=JSON.stringify([stem,state.floor,state.paint,state.light]);
      if(key!==currentKey) {
        currentKey=key;
        ready=background(stem,cam,structuredClone({floor:state.floor,paint:state.paint,light:state.light}));
      }
      try {
        el("load").textContent="Preparando la vista…";
        el("load").hidden=false;
        const frame=await ready;
        if (revision!==ticket) return;
        perspective(frame,cam,dims);
        el("load").hidden=true;
      } catch(error) {
        if(revision!==ticket) return;
        currentKey=null;
        el("load").textContent="No se pudo cargar la vista. Prueba otra vez o consulta la planta.";
        console.error(error);
        return;
      }
    }
    el("export").disabled=false;
    el("enlarge").disabled=false;
  }

  document.querySelectorAll("[data-cine-view]").forEach(btn => {
    btn.onclick=()=>{view=btn.dataset.cineView; update();};
  });
  el("plan").onclick=()=>{
    view=view==="planta" ? "sofa" : "planta"; update();
    canvas.scrollIntoView({block:"center"});
  };
  el("enlarge").onclick=()=>{
    const img=new Image(), box=document.createElement("div");
    box.className="cine-large";
    box.tabIndex=0;
    img.alt=view==="foto" ? el("source").alt : canvas.getAttribute("aria-label");
    img.src=view==="foto" ? el("source").src : canvas.toDataURL();
    box.append(img);
    showMedia(document.querySelector("[data-cine-view][aria-pressed=true]").textContent,box);
  };
  el("export").onclick=()=>{
    const a=document.createElement("a");
    a.download="salon-"+view+"-"+(el("on").checked || view==="alzado" ? diagonal+"in" : "apagado")+"-"+height+"cm.jpg";
    a.href=canvas.toDataURL("image/jpeg",.97);
    a.click();
  };
  el("controls").onsubmit=evt=>evt.preventDefault();
  el("controls").onreset=()=>{
    diagonal=80; height=cabinet.heights[0]; view="sofa"; el("on").checked=true;
    requestAnimationFrame(update);
  };
  for (const key of ["on","bottom","base"]) el(key).oninput=update;
  // The main tour loads first. Only decode these images on approach.
  describe(dimensions());
  const observer=new IntersectionObserver(entries=>{
    if(!entries[0].isIntersecting) return;
    observer.disconnect();
    listen(update);
    update();
  },{rootMargin:"250px"});
  observer.observe(el("canvas").parentElement);
})();
