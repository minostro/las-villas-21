"use strict";

function cabinetClearance(label,gap){
  label.textContent=gap>0 ? gap+" cm libres hasta la imagen." :
    gap<0 ? "El mueble invade "+(-gap)+" cm de la imagen." : "Sin margen bajo la imagen.";
  label.classList.toggle("oak-tight",gap<=0);
}

// One editor for the projection study, the panorama and the walkable room.
function cabinetControls(root,change){
  const model=window.salonFireplace;
  const names={width:"Ancho",depth:"Fondo",height:"Alto"};
  const fields={};
  let current;
  const create=(tag,className,text)=>{
    const element=document.createElement(tag);
    element.className=className;
    if(text)element.textContent=text;
    return element;
  };
  root.classList.add("oak-editor");
  for(const [key,name] of Object.entries(names)){
    const [min,max]=model.limits[key];
    const row=create("div","oak-row");
    const label=create("label","oak-label",name);
    const range=create("input","oak-range"), number=create("input","oak-number");
    range.type="range";
    number.type="number";
    number.inputMode="numeric";
    range.id=root.id+"-"+key;
    number.id=range.id+"-cm";
    label.htmlFor=range.id;
    number.setAttribute("aria-label",name+" en centímetros");
    for(const input of [range,number]){
      input.min=min;input.max=max;input.step=1;
      input.oninput=()=>{
        if(input.value && input.validity.valid)change({...current,[key]:input.valueAsNumber});
      };
    }
    const commit=()=>{
      const value=number.valueAsNumber;
      const next=Number.isFinite(value)?Math.min(max,Math.max(min,Math.round(value))):current[key];
      number.value=next;
      if(next!==current[key])change({...current,[key]:next});
    };
    number.onblur=commit;
    number.onkeydown=event=>{
      if(event.key==="Enter"){event.preventDefault();number.blur();}
      if(event.key==="Escape"){number.value=current[key];number.blur();}
    };
    const exact=create("span","oak-exact");
    exact.append(number,"cm");
    row.append(label,range,exact); root.append(row);
    fields[key]={range,number};
  }
  const space=create("p","oak-space");
  const reset=create("button","oak-reset","Restablecer mueble");
  reset.type="button";
  reset.onclick=()=>change(model.cabinetSize());
  root.append(space,reset);
  return selection=>{
    current=model.cabinetSize(selection);
    for(const [key,{range,number}] of Object.entries(fields)){
      range.value=current[key];
      range.setAttribute("aria-valuetext",current[key]+" cm");
      if(number.valueAsNumber!==current[key])number.value=current[key];
    }
    const side=(model.tvBay.width-current.width)/2;
    space.textContent=side>0 ? side.toLocaleString("es-ES")+" cm a cada lado del mueble." :
      "Sin margen lateral. Comprueba el ancho antes de fabricar.";
    space.classList.toggle("oak-tight",!side);
  };
}
