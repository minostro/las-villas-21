(() => {
  const media="design/proposals/house/media/service/";
  const poly=(w,h,s)=>s.trim().split(/\s+/).map(pair=>{const [x,y]=pair.split(",").map(Number);return [x/w,y/h];});
  // The basement is absent from the dimensioned drawing. The provisional grid
  // is aligned to the photographed square joints and identified as an estimate.
  function floor(w,h,quad,mask,holes=[]) {
    return {cm:[40,40],quad:poly(w,h,quad),mask:[poly(w,h,mask)],holes:holes.map(s=>poly(w,h,s))};
  }
  const front=(mask,holes)=>floor(626,846,"165,608 264,617 239,694 131,684",mask,holes);
  const wide=(mask,holes)=>floor(600,336,"219,248 253,254 225,272 190,264",mask,holes);
  window.houseRooms.push({
    id:"trastero",name:"Trastero",level:"Sótano",pages:[12],inspiration:"design/dossier-images/current/page-12-01.jpg",
    brief:"Concentrar las cajas en las estanterías del fondo permite reservar el centro para un banco de trabajo. Oculta los objetos apoyados en el suelo para valorar el paso.",
    scale:"El plano acotado cubre las tres plantas sobre rasante. Para el sótano se ha orientado una malla provisional con las juntas de la foto, suponiendo un lado de 40 cm. Medir una baldosa existente, la pared de las estanterías y la luz de la puerta para fijar la escala.",
    defaultShape:"cuadrado",defaultColor:"1A",
    toggles:[{id:"bultos",name:"Sillas, cajas y objetos sueltos",default:true}],
    views:[
      {name:"Desde la puerta",image:media+"trastero-puerta.jpg",source:"Fotograma de referencia del dossier, pág. 12, panel izquierdo. La zona vacía se reconstruyó a partir de este encuadre.",
        floor:front("0,449 63,449 70,445 78,452 164,450 221,451 234,453 233,481 248,489 274,493 288,477 310,482 313,492 321,494 328,479 349,474 350,517 393,520 396,529 373,571 377,578 367,599 377,599 367,628 371,635 394,609 411,610 399,632 405,635 417,618 433,631 433,677 440,704 462,706 458,846 92,846 56,696 58,584 24,586 12,553 74,559 94,551 95,539 83,531 14,521 0,493"),
        off:{bultos:{image:media+"trastero-entrada-despejado.webp",floor:front("0,447 63,449 68,445 79,451 160,448 165,452 175,450 180,441 449,446 459,519 460,597 477,605 461,846 93,846 0,490")}}},
      {name:"Hacia las estanterías",image:"site/photos/appraisal/page-32-im38.jpg",source:"Tasación, pág. 32, imagen 38. La zona vacía se reconstruyó a partir de esta fotografía.",
        floor:wide("105,254 118,249 124,222 142,225 151,215 184,210 198,207 204,208 206,201 216,205 244,202 271,207 287,216 299,216 335,219 344,223 348,219 371,226 370,244 380,261 399,264 409,248 432,248 430,280 439,280 443,265 465,266 463,316 491,322 519,322 533,320 540,336 133,336 116,312 131,303 127,292 115,296 109,282 119,277 107,266"),
        off:{bultos:{image:media+"trastero-general-despejado.webp",floor:wide("23,252 207,205 215,207 220,204 247,202 285,210 290,213 295,210 332,218 338,222 347,216 555,247 581,292 578,336 33,336")}}}
    ]
  });
})();
