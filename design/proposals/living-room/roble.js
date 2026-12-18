"use strict";

// Blender coordinates in metres. +X points from the chimney to the sofa,
// +Y towards the porch. All cameras intersect the same two solid volumes.
const SalonOak = (() => {
  const shader=`
    uniform vec3 oakSize; // width, depth and height
    uniform vec2 oakBack; // wall setback included, centre of the measured bay
    uniform float oakFocal;

    float woodHit(vec3 eye, vec3 inv, vec3 low, vec3 high, out vec3 face) {
      vec3 a=(low-eye)*inv, b=(high-eye)*inv;
      vec3 nearSide=min(a,b), farSide=max(a,b);
      float hit=max(nearSide.x,max(nearSide.y,nearSide.z));
      face=step(vec3(hit),nearSide);
      return (hit>0. && hit<=min(farSide.x,min(farSide.y,farSide.z))) ? hit : -1.;
    }
    float grain(vec2 p) {
      float t=p.y*470.+sin(15.*p.x+4.*sin(p.y*31.))+1.3*sin(73.*p.y+p.x*7.);
      return .026*sin(t)+.018*sin(2.6*t)+.034*sin(68.*p.y+.65*sin(p.x*13.))
            +.013*sin(t*5.7+4.*sin(p.x*70.));
    }
    // Return premultiplied colour so the same pass can be composited over
    // either an opaque panorama or the transparent gallery finish layer.
    vec4 oakLayer(vec3 origin,vec3 ray) {
      if(oakSize.x==0.)return vec4(0.);
      vec3 e=origin.yzx-vec3(oakBack.y,0.,oakBack.x), r=ray.yzx;
      vec3 inv=1./(r+vec3(0.0000001));
      float w=oakSize.x*.5, h=oakSize.z, d=oakSize.y;
      vec3 face;
      float hit=woodHit(e,inv,vec3(-w,.064,0.),vec3(w,h,d),face);
      bool plinth=hit<0.;
      if(plinth)hit=woodHit(e,inv,vec3(.095-w,0.,.06),vec3(w-.095,.065,d-.06),face);
      // An oblique sightline from the dining table can cross the mantel.
      if(e.x < -1.06 && r.x>0. && hit>0.){
        vec3 edge=e+r*((-1.06-e.x)*inv.x);
        if(edge.z<.416 && edge.y<1.16 && (edge.y>1.04 || edge.z<.36))return vec4(0.);
      }
      if(hit>0.) {
        vec3 p=e+r*hit;
        float px=clamp(length(ray)*hit/oakFocal,.001,.06);
        vec3 wood=vec3(.69,.442,.251);
        float light=.94-.10*p.x/w+.12*p.y/h;
        vec2 uv=p.xy;
        if(plinth) return vec4(vec3(.32,.185,.092)*(.48+.52*p.y/.065),1.);
        if(face.y>.5) {
          uv=p.xz;
          light*=.86+.22*p.z/d;
        }else if(face.x>.5){
          uv=p.yz;
          light*=p.x<0.?.76:1.07;
        }else{
          float edge=min(w-abs(p.x),min(p.y-.064,h-p.y));
          light*=.89+.11*smoothstep(0.,.005,edge);
          float inner=min(h-.024-p.y,p.y-.088);
          float seam=min(inner,min(w-.022-abs(p.x),abs(p.x)-w/3.));
          if(abs(p.x)<w/3. && inner>0.){
            float pitch=(2.*w/3.)/floor(2.*w/.075+.5);
            float u=mod(p.x+w/3.,pitch)-pitch*.5;
            float slat=1.-smoothstep(.0085-px*.5,.0085+px*.5,abs(u));
            float contrast=1.-smoothstep(.007,.026,px);
            light*=mix(.76,.22+slat*(.79+u*11.),contrast);
            uv=p.yx;
          }else if(seam>-.004){
            light*=.34+.66*smoothstep(.0008,.003+px*.35,abs(seam));
          }
        }
        light+=grain(uv)*(1.-smoothstep(.004,.022,px));
        return vec4(wood*light,1.);
      }
      // Soft shadows on the plaster and tile, including the recessed base.
      float floorT=r.y<-.0001 ? -e.y*inv.y : 1e4;
      float wallT=r.z<-.0001 ? (-.032-e.z)*inv.z : 1e4;
      vec3 p=e+r*min(floorT,wallT);
      float side=max(0.,abs(p.x)-w);
      if(side>.55 || p.z<-.033 || p.z>d+.55 || p.y>h+.55 || p.x < -1.06 || p.x>1.065)return vec4(0.);
      float shadow;
      if(floorT<wallT) {
        float distanceToBase=length(max(vec2(abs(p.x)-w+.095,abs(p.z-d*.5)-d*.5+.06),0.));
        shadow=.29*exp(-9.*length(vec2(side,max(0.,p.z-d))))+.48*exp(-25.*distanceToBase);
      } else {
        shadow=.31*exp(-10.*length(vec2(side,max(0.,p.y-h))));
      }
      return vec4(0.,0.,0.,shadow);
    }
  `;
  function bind(gl,program){
    const model=window.salonFireplace;
    const uniform=name=>gl.getUniformLocation(program,name);
    const {setback}=model.cinema.cabinet;
    gl.uniform2f(uniform("oakBack"),-2.8+setback/100,model.centre/100);
    const size=uniform("oakSize"),focalLength=uniform("oakFocal");
    return (choice,focal)=>{
      gl.uniform3f(size,choice?choice.width/100:0,choice?choice.depth/100:0,choice?choice.height/100:0);
      gl.uniform1f(focalLength,focal);
    };
  }
  function perspective(width,height){
    const canvas=document.createElement("canvas");
    canvas.width=width;canvas.height=height;
    const gl=canvas.getContext("webgl",{alpha:true,depth:false,antialias:false});
    const program=RoomSurfaceGL.screenProgram(gl,`precision highp float;
      varying vec2 uv;
      uniform vec3 origin;
      uniform vec2 span;
      `+shader+`
      void main(){
        gl_FragColor=oakLayer(origin,vec3(-1.,(uv.x-.5)*span.x,(.5-uv.y)*span.y));
      }`);
    const set=bind(gl,program);
    return (cam,choice)=>{
      set(choice,width*cam.distance/cam.span);
      gl.uniform3f(gl.getUniformLocation(program,"origin"),cam.distance/100-2.8,cam.centreY/100,cam.eye/100);
      gl.uniform2f(gl.getUniformLocation(program,"span"),cam.span/cam.distance,cam.span/cam.distance*height/width);
      gl.drawArrays(gl.TRIANGLES,0,3);
      return canvas;
    };
  }
  return {shader,bind,perspective};
})();
