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
  // A washable band on the tool wall, above the work surface. Its projection
  // follows the same wall in the cleared photograph, with more area exposed.
  const toolWall = (w,h,reference,outline,holes) => ({
    cm:[205,65], quad:poly(w,h,reference), mask:[poly(w,h,outline)],
    holes:holes.map(s=>poly(w,h,s))
  });
  const doorBand = hidden => toolWall(626,846,'171,303 455,293 450,389 176,385',
    hidden ? '171,303 455,293 450,389 176,385' :
      '171,303 455,293 451,357 411,372 383,366 375,347 368,339 357,338 345,343 339,359 334,380 321,383 313,373 308,375 310,379 273,377 260,370 250,352 235,350 185,350 177,355',
    ['205,317 211,309 220,310 229,320 226,325 215,326 206,326',
     '330,314 338,303 345,297 351,296 345,306 337,316']);
  const insideBand = hidden => toolWall(600,336,'350,145 558,161 555,217 348,187',
    hidden ? '350,145 558,161 555,217 348,187' :
      '350,145 558,161 555,199 531,193 511,190 495,185 494,181 488,180 480,172 467,166 457,166 450,173 444,189 430,183 411,181 398,178 392,175 386,174 380,173 368,169 350,167',
    ['369,146 372,140 376,141 381,148 381,154 377,156 369,155']);
  window.houseRooms.push({
    id:"trastero",name:"Trastero",level:"Sótano",pages:[12],inspiration:"design/dossier-images/current/page-12-01.jpg",
    brief:"Concentrar las cajas en las estanterías del fondo permite reservar el centro para un banco de trabajo. Oculta los objetos apoyados en el suelo para valorar el paso.",
    scale:"El plano acotado cubre las tres plantas sobre rasante. Para el sótano se ha orientado una malla provisional con las juntas de la foto, suponiendo un lado de 40 cm. Medir una baldosa existente, la pared de las estanterías y la luz de la puerta para fijar la escala.",
    defaultShape:"cuadrado",defaultColor:"1A",toggleWall:true,wallDefault:false,
    defaultWallShape:"ta006",defaultWallColor:"T2",wallLabel:"Frente del banco de trabajo",wallToggleLabel:"Probar la banda cerámica sobre el banco",
    toggles:[{id:"bultos",name:"Sillas, cajas y objetos sueltos",default:true}],
    views:[
      {name:"Desde la puerta",image:media+"trastero-puerta.jpg",source:"Fotograma de referencia del dossier, pág. 12, panel izquierdo. La zona vacía se reconstruyó a partir de este encuadre.",
        wall:doorBand(false),floor:front("0,449 63,449 70,445 78,452 164,450 221,451 234,453 233,481 248,489 274,493 288,477 310,482 313,492 321,494 328,479 349,474 350,517 393,520 396,529 373,571 377,578 367,599 377,599 367,628 371,635 394,609 411,610 399,632 405,635 417,618 433,631 433,677 440,704 462,706 458,846 92,846 56,696 58,584 24,586 12,553 74,559 94,551 95,539 83,531 14,521 0,493"),
        off:{bultos:{image:media+"trastero-entrada-despejado.webp",wall:doorBand(true),floor:front("0,447 63,449 68,445 79,451 160,448 165,452 175,450 180,441 449,446 459,519 460,597 477,605 461,846 93,846 0,490")}}},
      {name:"Hacia las estanterías",image:"site/photos/appraisal/page-32-im38.jpg",source:"Tasación, pág. 32, imagen 38. La zona vacía se reconstruyó a partir de esta fotografía.",
        wall:insideBand(false),floor:wide("105,254 118,249 124,222 142,225 151,215 184,210 198,207 204,208 206,201 216,205 244,202 271,207 287,216 299,216 335,219 344,223 348,219 371,226 370,244 380,261 399,264 409,248 432,248 430,280 439,280 443,265 465,266 463,316 491,322 519,322 533,320 540,336 133,336 116,312 131,303 127,292 115,296 109,282 119,277 107,266"),
        off:{bultos:{image:media+"trastero-general-despejado.webp",wall:insideBand(true),floor:wide("23,252 207,205 215,207 220,204 247,202 285,210 290,213 295,210 332,218 338,222 347,216 555,247 581,292 578,336 33,336")}}}
    ]
  });
})();
