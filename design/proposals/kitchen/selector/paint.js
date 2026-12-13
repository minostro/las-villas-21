"use strict";

const RoomPaint = (() => {
  const tones = new Map([
    ["neutral-white", "Neutral White", "#f4f4f4"],
    ["linen-white", "Linen White", "#ede1d2"]
  ].map(([id,name,color])=>[id,{id,name,color,rgb:color.slice(1).match(/../g).map(channel=>parseInt(channel,16))}]));

  const balusterTones = new Map([
    ["matte-black",{id:"matte-black",name:"Negro mate",color:"#202020",lang:"es"}],
    ...tones
  ]);

  function bind(fieldset, select, palette=tones) {
    const chips=document.createElement("div");
    chips.className="paint-chips";
    const choices=[];
    for(const [id,tone] of palette){
      const button=document.createElement("button");
      button.type="button"; button.value=id; button.lang=tone.lang??"en";
      button.dataset.tone=id; button.dataset.value=id;
      button.style.setProperty("--paint-color",tone.color);
      button.textContent=tone.name;
      button.title=tone.name+" · "+tone.color.toUpperCase();
      button.onclick=()=>select(id);
      choices.push(button); chips.append(button);
    }
    fieldset.append(chips);
    return value=>{
      for(const button of choices)button.setAttribute("aria-pressed",String(button.value===value));
    };
  }
  function panel(select) {
    const element=document.createElement("div");
    element.className="room-paint photo-paint";
    const groups=[];
    for(const [surface,label] of [["walls","Paredes"],["ceiling","Techo"]]){
      const group=document.createElement("fieldset"),legend=document.createElement("legend");
      legend.textContent=label; group.dataset.paint=surface; group.append(legend);
      groups.push({surface,group,mark:bind(group,tone=>select(surface,tone))});
      element.append(group);
    }
    function update(paint,visible) {
      element.hidden=!visible.walls && !visible.ceiling;
      for(const {surface,group,mark} of groups){
        group.hidden=!visible[surface]; mark(paint[surface]);
      }
    }
    return {element,update};
  }
  return {tones,balusterTones,bind,panel};
})();
