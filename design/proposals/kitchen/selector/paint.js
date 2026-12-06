"use strict";

const RoomPaint = (() => {
  const tones = new Map([
    ["neutral-white", {name:"Neutral White", color:"#f4f4f4", rgb:[244,244,244]}],
    ["linen-white", {name:"Linen White", color:"#ede1d2", rgb:[237,225,210]}]
  ]);

  function bind(fieldset, select) {
    const chips=document.createElement("div");
    chips.className="paint-chips";
    const choices=[];
    for(const [id,tone] of tones){
      const button=document.createElement("button");
      button.type="button"; button.value=id; button.lang="en";
      button.dataset.tone=id; button.dataset.value=id;
      button.style.setProperty("--paint-color",tone.color);
      button.textContent=tone.name;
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
  return {tones,bind,panel};
})();
