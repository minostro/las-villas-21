"use strict";
(async()=>{
  const params=new URLSearchParams(location.search);
  const clip=visitCatalog.videos.find(v=>v.number===Number(params.get("video")));
  const video=document.getElementById("film"),status=document.getElementById("loading");
  if(!clip){video.hidden=true;status.textContent="Selecciona un vídeo desde el índice.";return;}
  const t=Number(params.get("t")),start=Number.isFinite(t)&&t>=0&&t<clip.duration?t:0;
  const requestedEnd=Number(params.get("end"));
  const end=requestedEnd>start&&requestedEnd<=clip.duration?requestedEnd:null;
  const chapter=clip.chapters.filter(c=>c.start<=start).at(-1);
  const src="../../"+clip.file,raw=document.getElementById("raw");
  document.getElementById("back").href="index.html#IMG_"+clip.number;
  document.title=chapter.name+" · Villa 21";
  document.getElementById("clip-name").textContent=chapter.name;
  const time=s=>Math.floor(s/60)+":"+String(Math.floor(s%60)).padStart(2,"0")+
    (Number.isInteger(s)?"":","+String(Math.round((s%1)*100)).padStart(2,"0").replace(/0$/,""));
  document.getElementById("clip-time").textContent="IMG_"+clip.number+" · "+time(start)+(end?" – "+time(end):"");
  raw.href=src;raw.hidden=false;
  video.addEventListener("loadedmetadata",()=>{video.currentTime=start;},{once:true});
  video.addEventListener("loadeddata",()=>{status.hidden=true;},{once:true});
  const failed=()=>{status.hidden=false;status.textContent="No se ha podido abrir el vídeo. Puedes descargar el MP4 original.";};
  video.addEventListener("error",failed);
  if(end){
    video.addEventListener("timeupdate",()=>{if(!video.paused&&video.currentTime>=end)video.pause();});
    video.addEventListener("play",()=>{if(video.currentTime>=end||video.currentTime<start)video.currentTime=start;});
  }
  try{
    if(location.protocol==="file:"){video.src=src;return;}
    // A basic static server can return a whole MP4 for a Range request. A
    // local blob gives the browser a seekable resource on that server too.
    const head=await fetch(src,{method:"HEAD"});
    if(head.headers.get("Accept-Ranges")?.toLowerCase().includes("bytes")){video.src=src;return;}
    const response=await fetch(src);
    if(!response.ok)throw Error(String(response.status));
    const blobURL=URL.createObjectURL(await response.blob());
    video.src=blobURL;
    window.addEventListener("pagehide",e=>{if(!e.persisted)URL.revokeObjectURL(blobURL);});
  }catch{failed();}
})();
