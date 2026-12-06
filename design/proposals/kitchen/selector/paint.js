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
  return {tones,bind};
})();
