// Centimetres. Keep the object valid JSON for living-room/panorama/scene.py.
// Only tvBay is measured (owner, 16 Dec 2026). The rest describes the proposal.
window.salonFireplace = {
  "tvBay": {"width": 212, "height": 152},
  "centreY": 33,
  "mantel": {"width": 172, "depth": 44.8, "top": 116},
  "hearth": {"width": 163, "depth": 48, "top": 8.6},
  "cinema": {
    "projector": {"distance": 460, "centreY": 248, "bottom": 50, "diagonal": 80, "standWidth": 44, "standDepth": 40},
    "cabinet": {"width": 180, "depth": 36, "setback": 3.2, "heights": [38, 52]},
    "sofa": {"width": 304, "depth": 98, "centreY": 71, "centreFromWall": 510},
    "gallery": {
      "acceso": [1.66, -3.235, -19.4, 22, 0.414],
      "comedor": [0.5, -2.55, -9, 18, 0.33],
      "diagonal": [0.81, -2.06, -42, 19, 0.34],
      "chimenea": [1.55, 0.50, -89, 22, 0.40],
      "sofa": [-2.10, -0.18, 78, 23, 0.37],
      "interior": [0.04, 3.225, -178, 19, 0.397]
    },
    "cameras": {
      "sofa": {"distance": 510, "centreY": 71, "eye": 112, "span": 644},
      "detalle": {"distance": 280, "centreY": 165, "eye": 92, "span": 494}
    }
  }
};

{
  const {width, height} = window.salonFireplace.tvBay;
  const metres = cm => (cm/100).toFixed(2).replace(".", ",") + " m";
  window.salonFireplace.bayText = metres(width) + " de ancho y " + metres(height) + " de alto";
  const model = window.salonFireplace;
  const {cabinet, projector} = model.cinema;
  model.centre = model.centreY + (model.mantel.width+width)/2;
  model.sizes = [75,80,85,90];
  model.limits = {width:[80,width],depth:[20,65],height:[20,80]};
  model.cabinetSize = choice => {
    const dimensions={};
    for (const [key,[min,max]] of Object.entries(model.limits)) {
      const n=choice?.[key];
      dimensions[key]=Number.isInteger(n) && n>=min && n<=max ? n :
        key==="height" ? cabinet.heights[0] : cabinet[key];
    }
    return dimensions;
  };
  // Only the bay dimensions are survey data. A missing sill height stays unknown.
  model.selection = (choice={}) => ({
    diagonal:model.sizes.includes(choice?.diagonal) ? choice.diagonal : projector.diagonal,
    ...model.cabinetSize(choice),
    bottom:Number.isInteger(choice?.bottom) && choice.bottom>=35 && choice.bottom<=115 ? choice.bottom : projector.bottom,
    base:Number.isFinite(choice?.base) && choice.base>=0 && choice.base<=115 ? choice.base : null,
    on:choice?.on!==false
  });
  model.image = ({diagonal,bottom,height,width=cabinet.width,depth=cabinet.depth}) => {
    const w=diagonal*2.54*16/Math.hypot(16,9), h=w*9/16;
    // A cabinet above the level bottom ray intercepts light at its front edge.
    const scale=projector.distance/(projector.distance-depth-cabinet.setback);
    const shadow=Math.max(0,height-bottom)*scale;
    // A shorter cabinet may block only the middle of a wide picture.
    const offset=(projector.centreY-model.centre)*(1-scale);
    const left=Math.max(0,.5+(offset-width*scale/2)/w);
    const right=Math.min(1,.5+(offset+width*scale/2)/w);
    return {w,h,top:bottom+h,shadow,left,right};
  };
  // A fixed test image, so that every comparison has exactly the same crop.
  function seascape() {
    const image=document.createElement("canvas");
    image.width=960; image.height=540;
    const c=image.getContext("2d");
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

  let art;
  model.art = () => art ??= seascape();
}
