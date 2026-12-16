"use strict";
window.StudioPlan=(()=>{
  const M=StudioModel;
  const fmt=n=>Number(n.toFixed(1)).toLocaleString("es-ES");
  const esc=s=>String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll('"',"&quot;");
  const line=(x,y,X,Y,c="#69786f",width=.8,attrs="")=>`<path d="M${x} ${y} L${X} ${Y}" fill="none" stroke="${c}" stroke-width="${width}" ${attrs}/>`;
  const box=(x,y,w,d,c,r=0,attrs="")=>`<rect x="${x}" y="${y}" width="${w}" height="${d}" rx="${r}" fill="${c}" ${attrs}/>`;
  const text=(x,y,t,size=10,c="#30463b",a=0)=>`<text transform="translate(${x} ${y}) rotate(${a})" text-anchor="middle" dominant-baseline="central" font-size="${size}" fill="${c}" stroke="#f7f7f1" stroke-width="3" paint-order="stroke" font-weight="550">${esc(t)}</text>`;
  const colors={linen:"#eee6d6",sage:"#97af9e",clay:"#bd795b",oak:"#d3b086",walnut:"#936442"};
  function glyph(o){
    const {kind,w,d}=o,x=-w/2,y=-d/2,c=colors[o.finish],wood=c||"#cfa777";
    const rect=(l,t,b,h,f,r)=>box(x+l,y+t,b,h,f,r);
    let out=rect(0,0,w,d,wood,1.6);
    if(kind==="wallbed"){
      const {closed,mattressW,mattressD}=M.wallBed;
      out=rect(0,0,w,closed,wood,1)+rect(3,3,w-6,closed-6,"#f0e8d9",1);
      if(o.down){
        const mattress=glyph({kind:"bed",w:mattressW,d:mattressD,finish:"sage"});
        out+='<g transform="translate(0 '+(d-mattressD)/2+')">'+mattress+'</g>';
      }else out+=rect(w/2-11,closed-3,22,3,"#715337",1);
    }else if(["bed","double"].includes(kind)){
      const linen=c||"#fdfaf2",edge=c?"#837c68":"#b27667";
      out=rect(0,0,w,d,"#e2cdab",3)+rect(0,0,w,5,"#895e42",1)+rect(1,5,w-2,d-6,linen,5);
      const count=w>115?2:1;
      for(let j=0;j<count;j++)out+=rect(6+j*(w-8)/count,9,(w-8)/count-4,32,"#fffaf0",5);
      out+=rect(1,45,w-2,d-46,linen,4)+rect(1,42,w-2,12,"#f4ebdc",3)
        +box(x+7,y+61,w-14,d-68,"none",2,`stroke="${edge}" stroke-width="2.5"`)
        +line(x+10,y+65,x+10,y+d-11,edge,.5);
    }else if(kind==="rug")out=rect(0,0,w,d,c||"#d8bb8a",1)+rect(3,3,w-6,d-6,"none",1);
    else if(kind==="cabinet"||kind==="shelves"){
      const n=Math.max(2,Math.round(w/48));
      for(let j=1;j<n;j++)out+=line(x+j*w/n,y,x+j*w/n,-y,"#9c7958");
      out+=rect(1,d-4,w-2,3,"#a68663");
    }else if(kind==="desk"){
      out=rect(0,0,w,d,wood,1);
      if(o.fixed){
        for(const side of [0,.824])out+=rect(side*w,d*.33,w*.176,d*.67,"#b68a58",1);
        out+=rect(w/2-20,2,40,28,"#925f40",6);
      }
    }else if(kind==="mirror"){
      out=rect(0,0,w,d,"#a6c8cc",.6);
    }else if(kind==="radiator"){
      out=rect(0,0,w,d,"#f8f6ee",2);
      for(let j=3;j<w;j+=4)out+=line(x+j,y+1,x+j,-y-1);
    }else if(kind==="chair"||kind==="armchair")out=rect(0,0,w,d,c||"#bab59c",7)+rect(4,6,w-8,d-10,c||"#f4ead4",5);
    else if(kind==="lamp")out=`<circle r="${Math.min(w,d)/2}" fill="${c||'#f4ead4'}"/><circle r="4" fill="#83644b"/>`;
    else if(kind==="partition")out=rect(0,0,w,d,"#52665b");
    return out;
  }
  function icon(kind){
    const o=M.make(kind);
    return `<svg viewBox="-105 -108 210 216"><g stroke="#5b5e4f" stroke-width="3" transform="scale(${175/Math.max(o.w,o.d)})">${glyph(o)}</g></svg>`;
  }
  const point=(svg,e)=>{
    const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    return [Math.round(pt.x),Math.round(pt.y)];
  };
  function draw(svg,s,{id,tab,ruler=[],zoom=1,cx=0,cy=0,readonly=false,floor,wall,compare,ray}={}){
    const {w,d,thick:t}=s,room=tab==='room',green="#237054",clay="#af512e";
    const unit=Math.max(w,d)/310,extra=t+43*unit;
    const pad=compare?Math.max(extra,compare.thick+43*Math.max(compare.w,compare.d)/310):extra;
    const width=(Math.max(w,compare?.w||0)+pad*2)/zoom,height=(Math.max(d,compare?.d||0)+pad*2)/zoom;
    svg.setAttribute("viewBox",[w/2-width/2+cx,d/2-height/2+cy,width,height].join(" "));
    const key=svg.id;
    let html=`<defs><pattern id="grid${key}" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M0 25V0H25" fill="none" stroke="#9f9282" opacity=".26"/></pattern>`;
    if(floor)html+=`<pattern id="terra${key}" width="${floor.w}" height="${floor.d}" patternUnits="userSpaceOnUse"><image width="${floor.w}" height="${floor.d}" preserveAspectRatio="none" href="${floor.src}"/></pattern>`;
    html+="</defs>"+box(0,0,w,d,"#fffcf6")+box(0,0,w,d,'url(#'+(floor?'terra':'grid')+key+')',0,'opacity=".46"');
    const bounds=[[-t,-t,w+t*2,t],[w,0,t,d],[-t,d,w+t*2,t],[-t,0,t,d]];
    bounds.forEach((args,i)=>{
      html+=box(...args,room&&wall===i?clay:"#45564d",0,`data-wall="${i}"`);
      if(room){
        const [x,y]=M.opening(s,{start:0,side:i},M.length(s,i)/2,-t/2);
        html+=`<circle cx="${x}" cy="${y}" r="4" fill="#fff" stroke="${clay}" data-wall="${i}"/>`;
      }
    });

    for(const h of s.holes){
      const selected=room&&id===h.id;
      const ink=selected?clay:"#63675d";
      const pt=(u,v)=>M.opening(s,h,u,v);
      html+=`<g data-id="${h.id}" ${room?'data-movable=""':''}><polygon points="${[pt(0,0),pt(h.w,0),pt(h.w,-t),pt(0,-t)].join(" ")}" stroke="${ink}" fill="${selected?'#f3ceaf':'#fffcf4'}"/>`;
      if(h.kind==="door"){
        const [a,b,...curve]=M.sector(s,h),end=curve.at(-1);
        html+=`<polyline fill="${selected?'#ffdaa766':'#ffffff70'}" stroke="${ink}" stroke-dasharray="3 2" points="${[a,b,...curve].join(' ')}"/>`+line(...a,...end,ink,2.5);
      }else{
        for(const pos of [-t*.35,-t*.65])html+=line(...pt(0,pos),...pt(h.w,pos),ink);
        html+=line(...pt(h.w/2,0),...pt(h.w/2,-t),ink,2);
      }
      html+='</g>';
    }
    const dim=(x,y,l,v)=>{
      html+=`<g transform="translate(${x} ${y}) rotate(${v?90:0})" pointer-events="none">`+line(0,0,l,0)
        +line(-3,4,3,-4)+line(l-3,4,l+3,-4)+text(l/2,0,fmt(l)+" cm",11.5*unit,"#344e42",v?180:0)+'</g>';
    };
    dim(0,-t-20*unit,w,false);dim(-t-20*unit,0,d,true);
    const items=s.items.filter(o=>!['art','fan'].includes(o.kind)).sort((a,b)=>Number(b.kind==='rug')-Number(a.kind==='rug')||a.z-b.z);
    for(const o of items){
      const selected=id===o.id&&!readonly,move=!o.fixed&&!o.locked&&(tab===(o.kind==='partition'?'room':'items'));
      const x=-o.w/2,y=-o.d/2;
      html+=`<g transform="translate(${o.x} ${o.y}) rotate(${o.a})" stroke="#766b57" stroke-width=".75" data-id="${o.id}" ${move?'data-movable=""':''}><title>${esc(o.label)}</title>`;
      html+=`<g opacity="${o.kind==='shelf'?.64:1}">${glyph(o)}</g>`;
      if(selected){
        html+=box(x,y,o.w,o.d,"#24694e12",1,`stroke="${green}" stroke-width="2"`);
        if(move)for(const [sx,sy] of [[-1,-1],[1,-1],[-1,1],[1,1]])
          html+=box(-x*sx-3,-y*sy-3,6,6,"#fff",1,`stroke="${green}" stroke-width="1.5" data-handle="${sx},${sy}"`);
      }
      html+='</g>';
      if(o.kind==="wallbed")
        html+=text(o.x,o.y,o.down?"Abierta · "+fmt(o.d):"Plegada · "+fmt(o.d),9*unit,green,o.down?0:-90);
      else if((selected||o.kind==='bed'||o.kind==='cabinet'||o.kind==='desk')&&Math.min(o.w,o.d)>36)
        html+=text(o.x,o.y,fmt(o.w)+' × '+fmt(o.d),Math.min(10*unit,Math.max(o.w,o.d)/6),selected?green:'#5a5244',o.a%180===0&&o.d>o.w?-90:0);
    }
    const band=s.wall.active&&M.band(s);
    if(band)html+=line(...M.opening(s,band,0,2),...M.opening(s,band,band.end-band.start,2),clay,3,'data-band="" pointer-events="none"');
    const active=items.find(o=>o.id===id);
    if(active&&!active.fixed&&active.kind!=='rug'){
      const {x,y}=active,[a,b]=M.extents(active),g=M.gaps(s,active);
      for(const [dx,dy,n] of [[1,0,g.right],[-1,0,g.left],[0,1,g.bottom],[0,-1,g.top]]){
        if(n<16*unit)continue;
        const X=x+dx*a,Y=y+dy*b;
        html+=line(X,Y,X+dx*n,Y+dy*n,green,1,'stroke-dasharray="2 2" pointer-events="none"')+text(X+dx*n/2,Y+dy*n/2,n+'',(n<24*unit?8:10)*unit,green);
      }
    }
    if(ray){
      const angle=Math.atan2(ray.dy*d,ray.dx*w)*180/Math.PI;
      html+='<g data-direction="'+ray.id+'" pointer-events="none" transform="translate('+ray.x*w+' '+ray.y*d+') rotate('+angle+') scale('+unit+')">'+
        '<path d="M0 0 L58 -24 A63 63 0 0 1 58 24Z" fill="#cb562320"/>'+
        '<path d="M0 0H52M42 -7L52 0 42 7" fill="none" stroke="#99431f" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'+
        '<circle r="7" fill="#99431f" stroke="white" stroke-width="2"/></g>';
    }
    if(ruler.length){
      const [p,q]=ruler;
      for(const [x,y] of ruler)html+=`<circle cx="${x}" cy="${y}" r="4" fill="${clay}"/>`;
      if(q)html+=line(...p,...q,clay,1.7)+text((p[0]+q[0])/2,(p[1]+q[1])/2,fmt(M.distance(p,q))+' cm',13*unit,clay);
    }
    svg.innerHTML=html;
  }
  return {draw,point,icon,colors,fmt,esc};
})();
