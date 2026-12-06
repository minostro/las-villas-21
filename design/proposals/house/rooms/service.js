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
  // Removing the stored items reveals extra plaster in the two cleared photographs.
  function doorPaint(cleared) {
    const points = text => poly(626, 846, text);
    const fixed = [
      '0,250 31,249 48,284 48,254 137,250 139,245 159,249 186,436 187,453 0,453',
      '233,279 247,258 272,233 281,223 288,219 288,212 281,208 282,200 288,202 293,213 292,223 281,237 258,258 238,280',
      '333,311 370,267 375,260 380,262 377,267 338,315',
    ];
    const contents = cleared ? [
      '205,323 206,317 211,310 217,309 222,312 228,319 229,324',
      '461,306 468,300 468,304 465,308',
      '475,456 489,410 501,393 506,389 502,433 480,480',
    ] : [
      '207,318 208,311 213,307 223,310 229,318 229,327 223,336 216,338 210,334 204,328',
      '407,372 453,318 461,305 469,301 467,307 462,312 457,314 411,372',
      '173,381 180,355 185,350 226,350 245,354 251,362 263,362 268,383 282,379 292,381 314,381 319,379 328,346 337,338 349,338 354,344 372,338 380,344 380,358 413,366 436,367 449,366 454,372 457,394 475,398 488,393 504,390 502,454 471,579 177,521',
    ];
    const walls = ['0,200 281,184 285,202 319,199 320,189 329,197 344,194 350,185 463,173 492,52 536,0 543,0 501,393 492,406 489,424 483,440 483,456 475,462 457,459 454,443 185,436 0,431'];
    if (cleared) walls.push('457,441 482,457 480,482 479,522 475,553 465,556 459,532');
    return {
      walls: { mask: walls.map(points), holes: [...fixed, ...contents].map(points) },
      ceiling: {
        mask: ['0,0 536,0 492,52 463,173 347,184 325,185 285,181 0,198'].map(points),
        holes: [
          '0,65 189,130 184,124 176,118 0,135 0,125 107,117 0,79',
          '103,109 167,107 181,112 198,128 210,128 211,115 70,0 79,0 215,105 219,113 217,126 208,134 293,164 332,173 347,182 351,191 342,195 336,189 331,184 328,198 320,200 318,181 232,151 168,135 0,151 0,137 146,126',
        ].map(points)
      }
    };
  }
  function insidePaint(cleared) {
    const points = text => poly(600, 336, text);
    const fixed = [
      '386,123 401,109 417,96 425,91 429,86 426,81 426,77 431,77 434,83 434,88 427,95 390,126',
      '455,144 488,115 491,112 497,113 496,116 461,148 454,148',
      '367,148 369,141 373,137 377,141 381,146 380,153 376,158 371,158 367,153',
      '576,146 581,144 585,145 582,150 577,153 574,152',
    ];
    const contents = cleared ? [
      '188,146 209,146 208,113 246,112 249,109 290,108 292,110 349,108 350,113 348,185 350,213 347,223 334,223 334,209 296,205 290,213 286,213 285,201 249,197 241,202 216,206 213,210 208,209 207,205 208,156 204,155 204,163 201,167 198,166 197,151 194,152 193,164 189,163',
      '16,297 23,296 24,318 18,320',
    ] : [
      '188,146 209,145 208,113 246,112 249,109 290,108 292,110 349,108 350,113 348,185 350,213 347,223 334,223 334,209 296,205 290,213 286,213 285,201 249,197 241,202 216,206 213,210 208,209 207,205 194,209',
      '0,230 16,230 19,225 42,225 52,221 58,224 71,222 79,208 78,168 80,156 83,153 100,153 104,158 110,174 114,185 121,198 142,198 151,200 158,211 160,224 142,247 0,298',
      '344,209 345,174 351,162 363,162 388,168 398,174 402,186 418,186 426,190 433,190 439,194 449,193 456,171 466,164 476,162 487,166 495,171 515,182 520,185 552,166 576,151 576,155 523,188 563,196 568,203 567,220 574,227 582,249 600,263 600,336 535,336 350,261',
    ];
    const walls = ['0,50 242,89 428,68 431,77 449,78 449,70 456,73 468,74 475,67 578,49 600,22 600,336 578,336 582,293 555,244 347,212 294,200 245,196 23,249 0,112'];
    return {
      walls: { mask: walls.map(points), holes: [...fixed, ...contents].map(points) },
      ceiling: {
        mask: ['0,0 600,0 600,22 578,49 474,65 455,64 447,66 428,65 241,87 0,48'].map(points),
        holes: ['201,0 223,0 249,14 283,27 323,37 350,37 369,33 338,0 346,0 385,29 390,34 388,39 383,43 401,47 448,54 462,59 469,65 469,72 461,73 455,67 454,76 448,79 446,64 386,52 369,48 236,76 229,75 226,66 325,44 280,33 241,20'].map(points)
      }
    };
  }
  window.houseRooms.push({
    id:"trastero",name:"Trastero",level:"Sótano",pages:[12],inspiration:"design/dossier-images/current/page-12-01.jpg",
    brief:"Concentrar las cajas en las estanterías del fondo permite reservar el centro para un banco de trabajo. Oculta los objetos apoyados en el suelo para valorar el paso.",
    scale:"El plano acotado cubre las tres plantas sobre rasante. Para el sótano se ha orientado una malla provisional con las juntas de la foto, suponiendo un lado de 40 cm. Medir una baldosa existente, la pared de las estanterías y la luz de la puerta para fijar la escala.",
    defaultShape:"cuadrado",defaultColor:"1A",toggleWall:true,wallDefault:false,
    defaultWallShape:"ta006",defaultWallColor:"T2",wallLabel:"Frente del banco de trabajo",wallToggleLabel:"Probar la banda cerámica sobre el banco",
    toggles:[{id:"bultos",name:"Sillas, cajas y objetos sueltos",default:true}],
    views:[
      {name:"Desde la puerta",image:media+"trastero-puerta.jpg",source:"Fotograma de referencia del dossier, pág. 12, panel izquierdo. La zona vacía se reconstruyó a partir de este encuadre.",
        paint:doorPaint(false),wall:doorBand(false),floor:front("0,449 63,449 70,445 78,452 164,450 221,451 234,453 233,481 248,489 274,493 288,477 310,482 313,492 321,494 328,479 349,474 350,517 393,520 396,529 373,571 377,578 367,599 377,599 367,628 371,635 394,609 411,610 399,632 405,635 417,618 433,631 433,677 440,704 462,706 458,846 92,846 56,696 58,584 24,586 12,553 74,559 94,551 95,539 83,531 14,521 0,493"),
        off:{bultos:{image:media+"trastero-entrada-despejado.webp",paint:doorPaint(true),wall:doorBand(true),floor:front("0,447 63,449 68,445 79,451 160,448 165,452 175,450 180,441 449,446 459,519 460,597 477,605 461,846 93,846 0,490")}}},
      {name:"Hacia las estanterías",image:"site/photos/appraisal/page-32-im38.jpg",source:"Tasación, pág. 32, imagen 38. La zona vacía se reconstruyó a partir de esta fotografía.",
        paint:insidePaint(false),wall:insideBand(false),floor:wide("105,254 118,249 124,222 142,225 151,215 184,210 198,207 204,208 206,201 216,205 244,202 271,207 287,216 299,216 335,219 344,223 348,219 371,226 370,244 380,261 399,264 409,248 432,248 430,280 439,280 443,265 465,266 463,316 491,322 519,322 533,320 540,336 133,336 116,312 131,303 127,292 115,296 109,282 119,277 107,266"),
        off:{bultos:{image:media+"trastero-general-despejado.webp",paint:insidePaint(true),wall:insideBand(true),floor:wide("23,252 207,205 215,207 220,204 247,202 285,210 290,213 295,210 332,218 338,222 347,216 555,247 581,292 578,336 33,336")}}}
    ]
  });
})();
