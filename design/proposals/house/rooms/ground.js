(() => {
  const media = 'design/proposals/house/media/ground/';
  const survey = 'site/photos/building-survey/';
  const appraisal = 'site/photos/appraisal/';

  // Contornos en píxeles de la foto íntegra. La referencia de escala puede pasar por detrás de un mueble.
  function camera(width, height) {
    const points = text => text.trim().split(/\s+/).map(pair => {
      const [x, y] = pair.split(',').map(Number);
      return [x / width, y / height];
    });
    const plane = (cm, reference, outline, holes = []) => ({
      cm, quad: points(reference),
      mask: (Array.isArray(outline) ? outline : [outline]).map(points), holes: holes.map(points)
    });
    return { points, plane };
  }
  const landscape = camera(600, 336);
  const portrait = camera(512, 910);
  const surveyLiving = camera(630, 473);

  const hearthFloor = surveyLiving.plane([150, 70], '168,299 318,319 277,356 101,329', [
    '150,288 227,299 228,296 269,303 324,312 328,309 560,348 557,351 554,357 564,362 578,364 581,374 586,377 582,382 555,380 541,387 526,370 515,355 497,351 461,348 443,347 425,346 420,348 396,347 370,349 362,356 363,342 358,336 337,336 327,341 318,350 291,347 262,342 228,338 195,329 154,319',
    '0,361 7,365 31,366 28,382 23,387 31,390 39,388 44,412 67,429 126,449 181,468 190,473 0,473',
    '354,397 368,414 396,426 397,439 382,437 369,442 366,456 357,473 341,473',
    '409,431 447,426 459,419 458,443 455,461 445,452 420,446 412,442',
    '377,454 397,451 398,473 369,473', '414,454 439,459 445,473 416,473'
  ]);
  const lowTable = [
    '187,297 220,285 240,284 270,285 285,290 323,292 327,295 320,308 304,317 295,318 192,306',
    '197,303 204,305 205,329 200,330', '229,307 234,308 234,328 229,327',
    '296,314 303,315 303,347 296,345', '317,301 322,299 321,342 315,346'
  ];
  const glassTable = [
    '153,235 163,226 186,221 199,218 210,226 224,247 226,254 181,273 168,267',
    '159,238 165,241 171,272 167,276', '193,231 199,229 201,255 196,257',
    '174,263 183,265 186,305 182,308', '217,252 223,251 225,291 221,293'
  ];
  const diningFloor = landscape.plane([220, 160], '133,253 260,214 350,233 163,314', [
    '103,240 121,236 145,230 152,227 154,231 158,233 160,242 166,242 168,235 183,233 186,238 189,238 192,231 198,226 206,224 205,237 208,245 225,258 240,273 232,281 230,293 228,305 230,311 226,320 227,336 123,336 119,313 113,283 107,283',
    '327,336 328,320 335,302 333,299 336,297 340,266 343,244 340,238 327,233 309,229 308,224 315,216 323,219 324,223 327,224 328,214 334,215 333,229 337,229 339,223 340,216 345,217 346,231 349,231 350,216 365,219 368,236 372,235 373,217 381,218 382,229 387,228 388,218 394,215 398,238 401,240 401,235 400,213 404,211 412,231 415,233 410,211 415,211 494,228 494,243 510,249 512,256 510,264 512,275 521,284 490,319 499,336'
  ]);
  function occlude(plane, points, holes) {
    return { ...plane, holes: [...plane.holes, ...holes.map(points)] };
  }
  function enamel(points, strokes, glass = []) {
    return { carpinteria: { material: 'enamel', color: '#ede6d7', mask: strokes.map(points), holes: glass.map(points) } };
  }
  const glazedDoors = enamel(surveyLiving.points, [
    '0,141 80,148 81,151 18,150 31,249 27,252 26,256 31,272 36,285 14,285 0,293',
    '78,153 120,153 132,272 126,273 104,274 100,272 101,257 99,248 95,243 91,243'
  ], [
    '0,159 4,159 10,191 0,192', '0,196 10,195 15,225 0,227', '0,230 16,229 21,257 5,260',
    '86,164 98,164 101,190 88,191', '101,164 111,164 113,190 103,190',
    '89,193 101,193 104,216 91,218', '104,193 113,193 116,217 106,217',
    '92,220 104,220 107,245 100,245 96,243', '107,220 116,220 119,246 109,245',
    '122,217 128,217 127,222 122,221'
  ]);
  const gardenWindow = enamel(landscape.points, [
    '141,121 254,115 255,119 142,126',
    '179,125 191,123 197,192 187,194 186,180 183,171',
    '228,122 235,121 240,182 239,186 234,193',
    '250,121 255,118 258,186 251,184'
  ]);
  const living = {
    modelKey: 'villa21.living-room.floor-model.v1',
    id: 'salon', name: 'Salón y comedor', level: 'Planta baja', pages: [65, 26, 55, 48],
    defaultShape: 'hexagono', defaultColor: '2B',
    brief: 'El suelo elegido para el salón y el comedor es el hexágono TERRA TA018 de 17 × 15 cm en 2B unicolor, pendiente de comprobar la muestra física. El suelo y la pintura se comparten con la propuesta en 360°. La mesa de cristal y la carpintería cambian solo en estas fotos. En el modelo puedes comparar los pufs y consultar la planta amueblada.',
    scale: 'El hueco del televisor actual, a la derecha de la chimenea, mide ' + window.salonFireplace.bayText + '. El plano indica una crujía de 6,05 m y un fondo de 7,00 m. Medir el ancho interior y el hueco entre el sofá y el hogar antes de mover el mobiliario.',
    toggles: [{ id: 'mesa', name: 'Mesa de centro de cristal', default: true },
      { id: 'carpinteria', name: 'Carpintería en blanco cálido', default: false }],
    views: [
      { name: 'Hacia la chimenea', image: survey + 'page-31-image147.jpg',
        paint: {
          walls: plaster(surveyLiving, [
            '0,117 96,132 99,136 99,152 82,152 80,148 0,141',
            '611,97 625,91 614,180 600,247 594,303 577,365 572,364 593,241 584,240',
            '597,91 630,68 630,80 607,101'
          ]),
          ceiling: plaster(surveyLiving, [
            '0,0 630,0 630,66 596,93 416,109 412,108 412,102 176,124 175,127 98,133 0,117'
          ],['89,37 97,35 106,40 107,47 99,47 90,43','271,0 291,0 289,6 282,8 274,7'])
        },
        source: 'Inspección de la vivienda · site/photos/building-survey/page-31-image147.jpg. Al ocultar la mesa se reconstruye el suelo que tapaba.',
        treatments: glazedDoors, floor: occlude(hearthFloor, surveyLiving.points, lowTable),
        off: { mesa: { image: media + 'mesa-chimenea.webp', floor: hearthFloor } } },
      { name: 'Hacia el comedor', image: appraisal + 'page-33-im41.jpg',
        paint: {
          walls: plaster(landscape, [
            '71,111 265,109 330,103 600,56 600,199 556,196 538,202 517,214 496,214 496,225 416,209 416,180 399,177 375,174 352,172 334,170 334,163 304,163 300,170 284,172 283,186 277,186 276,115 99,119 114,234 102,239 99,213 87,210',
            '417,190 495,210 494,227 414,208'
          ],['307,120 327,118 329,148 309,150','365,107 430,97 430,161 366,158',
            '527,92 600,82 600,162 527,163','521,182 533,181 534,192 521,193','535,179 590,182 591,198 536,196']),
          ceiling: plaster(landscape, [
            '0,0 600,0 600,56 331,101 263,108 72,110 29,34 28,29 0,24'
          ],['82,53 95,54 102,58 98,62 90,61','88,83 96,84 98,88 91,87',
            '307,72 314,70 319,75 315,80 308,78','404,41 412,38 420,39 417,45 408,48'])
        },
        source: 'Tasación · site/photos/appraisal/page-33-im41.jpg. Vista diagonal desde el lado de la librería. La zona bajo la mesa es una reconstrucción.',
        treatments: gardenWindow, floor: occlude(diningFloor, landscape.points, glassTable),
        off: { mesa: { image: media + 'mesa-comedor.webp', floor: diningFloor } } }
    ]
  };

  // The room page uses the same survey-photo masks and furniture treatments.
  window.salonPhotoRoom = living;
  if (!window.houseRooms) return;

  // Existing exterior skirting, measured approximately in the reference photos.
  const outdoorWall = { toggleWall: true, wallDefault: false, wallLabel: 'Rodapié exterior',
    wallToggleLabel: 'Probar el rodapié cerámico', defaultWallShape: 'ta006', defaultWallColor: 'T2' };
  const entranceFloor = landscape.plane([120, 120], '291,283 360,284 373,316 282,315',
    '0,324 159,275 186,275 187,274 228,274 231,271 250,271 259,280 294,287 319,255 353,255 355,253 401,255 402,271 461,336 0,336');
  const entranceReverse = camera(682, 512);
  // The same square paving is visible on the two façades and around the drain.
  // Two joints span about 1.20 m against the 2.65 m entrance bay. The square
  // is estimated at 60 cm until an original slab or the courtyard is measured.
  const entranceInspection = camera(581, 774);
  const inspectionFloor = entranceInspection.plane([120,60], '254,644 387,664 385,712 227,677',
    '0,629 117,578 143,567 161,567 158,571 200,578 217,569 231,572 257,576 258,587 272,590 272,598 317,606 323,607 350,540 357,540 396,543 403,543 460,552 472,553 474,566 485,572 489,580 581,692 581,774 0,774');
  const inspectionHoop = [
    '138,580 153,576 170,577 182,581 199,579 222,583 229,589 230,594 220,606 213,610 190,607 184,605 172,605 164,603 151,601 138,598',
    '135,566 145,564 140,609 139,631 131,633 130,626',
    '136,606 138,611 113,624 131,625 131,631 106,628 106,623',
    '137,627 160,631 184,607 193,605 168,634 162,637 137,632'
  ];
  const entranceWalk = camera(512, 910);
  const walkDrain = '420,584 435,582 450,582 461,595 457,600 443,603 431,602 422,595';
  const walkthroughFloor = entranceWalk.plane([120,60], '146,618 331,612 355,678 115,685',
    '0,540 56,506 67,502 68,499 84,489 104,489 104,486 159,486 168,482 175,482 212,482 215,482 216,490 234,490 235,496 279,496 281,449 316,445 376,447 377,450 388,453 392,453 394,461 408,469 512,525 512,910 0,910',[walkDrain]);
  const walkHoop = [
    '106,491 120,489 142,493 162,494 165,489 187,488 194,495 190,507 170,510 162,508 140,507 131,506 112,509 99,512 99,504',
    '117,478 126,478 133,518 135,529 129,533 124,530',
    '117,508 124,508 105,527 124,526 125,531 99,532 98,527',
    '134,526 157,525 165,509 171,507 163,528 159,531 134,531'
  ];
  const drainDetail = camera(682,512);
  const entrance = {
    ...outdoorWall, photographicTour: true, id: 'terraza-entrada', name: 'Terraza de entrada', level: 'Planta baja', pages: [41, 42, 25],
    defaultShape: 'ta021', defaultColor: '7A', defaultSecond: '10B',
    brief: 'Carretes rojizos y arena de la pareja A del dossier. La madera de las puertas y la jardinera siguen dando carácter al patio. Compara la fachada y la cancela desde las fotos de la visita, o mira cómo llega la baldosa hasta el desagüe. La canasta portátil puede retirarse en las vistas de la fachada.',
    scale: 'El frente de la parcela mide 6,05 m. La cocina ocupa una banda de 3,45 m junto al vestíbulo de 2,65 m según las cotas del plano. Las juntas de las fotos dan una losa existente estimada en 60 cm. Comprobar una losa, el fondo del patio y el ancho útil junto a la jardinera.',
    toggles: [{ id: 'canasta', name: 'Canasta portátil', default: true }],
    views: [
      { name: 'Hacia la casa', image: appraisal + 'page-33-im40.jpg',
        source: 'Tasación · site/photos/appraisal/page-33-im40.jpg. La vista sin canasta reconstruye únicamente el espacio que ocultaba.',
        wall: landscape.plane([360, 10], '0,312 161,268 159,275 0,324', '0,312 161,268 159,275 0,324'),
        floor: occlude(entranceFloor, landscape.points, [
          '162,270 170,270 169,276 180,274 204,276 221,275 229,277 232,281 230,285 222,291 214,292 201,292 190,291 183,289 173,288 169,292 169,306 162,307',
          '164,292 145,302 145,305 163,306 163,302 151,302 164,296',
          '168,304 181,305 199,292 204,292 185,307 182,308 167,306'
        ]),
        off: { canasta: { image: media + 'canasta.webp', floor: entranceFloor } } },
      { name: 'Hacia la cancela', image: survey + 'page-12-image67.jpg',
        source: 'Inspección de la vivienda · site/photos/building-survey/page-12-image67.jpg. Contracampo desde la casa. La canasta queda detrás de esta cámara.',
        wall: entranceReverse.plane([360, 10], '514,342 610,512 598,512 510,354',
          '514,342 609,512 598,512 510,354'),
        floor: entranceReverse.plane([100, 100], '309,353 400,365 365,426 244,405',
          '0,363 102,335 190,315 333,301 351,296 420,304 427,304 428,311 449,312 478,317 483,318 485,344 492,351 493,361 505,366 510,354 598,512 0,512', [
            '448,323 464,313 471,316 470,342 463,350 450,348', '66,393 71,388 83,384 95,383 93,388 82,394 70,397'
          ]) },
      { name: 'Fachada desde el lateral', image: media + 'patio-fachada-inspeccion.jpg',
        source: 'Inspección, pág. 1, imagen 14. La misma toma aparece a menor resolución en la pág. 13. El JPEG original conserva todos sus píxeles, orientado en vertical. Al quitar la canasta se reconstruye únicamente lo que tapaba.',
        floor: occlude(inspectionFloor, entranceInspection.points, inspectionHoop),
        wall: entranceInspection.plane([165,10], '0,617 117,568 117,578 0,629', '0,617 117,568 117,578 0,629'),
        off: {canasta: {image:media+'patio-inspeccion-sin-canasta.webp', floor:inspectionFloor}} },
      { id: 'terrace-source-0', name: 'Desde la cancela hacia el desagüe y la entrada', image: media + 'patio-IMG_2958-15s.webp',
        source: 'Fotograma 450 de IMG_2958.mp4, extraído del vídeo a 00:15,000 y guardado sin pérdida a 512 × 910. El dossier reproduce el mismo encuadre en la pág. 24. Las juntas originales sitúan el desagüe entre la cancela y los dos accesos. La zona que ocupaba la canasta se reconstruye al ocultarla.',
        floor: occlude(walkthroughFloor, entranceWalk.points, walkHoop),
        wall: entranceWalk.plane([90,10], '0,528 56,495 56,505 0,540', '0,528 56,495 56,505 0,540'),
        off: {canasta: {image:media+'patio-visita-sin-canasta.webp',floor:walkthroughFloor}} },
      { name:'Detalle del desagüe', image:survey+'page-14-image75.jpg',
        source:'Inspección, pág. 14, imagen 75. Vista cenital del sumidero de la terraza delantera con la rejilla retirada. Se conserva el cuerpo del desagüe y se estima la escala a partir de las juntas de la losa.',
        floor:drainDetail.plane([60,60], '185,54 497,60 522,387 137,374', '0,0 682,0 682,512 0,512',[
          '317,187 429,188 432,299 310,297',
          '184,54 186,54 319,188 317,190','496,60 499,60 429,190 426,190',
          '310,296 313,297 139,375 136,374','428,298 431,297 524,387 521,388'
        ]) }
    ]
  };

  const porchToGarden = landscape.plane([255, 130], '0,248 202,201 304,251 48,330',
    '0,254 48,239 195,202 204,205 300,255 340,273 460,335 460,336 0,336', [
      '0,190 42,182 48,194 55,197 78,193 76,199 66,202 59,214 77,235 78,239 73,239 57,226 51,223 42,232 54,245 55,250 49,251 35,238 25,243 9,245 4,259 0,281',
      '203,202 209,202 472,336 464,336', '0,258 5,266 5,279 0,300'
    ]);
  const porchFurnitureA = [
    '49,189 58,186 74,218 96,208 91,210 124,204 151,197 178,191 213,202 227,214 257,226 282,226 307,211 314,214 311,336 229,336 227,274 153,304 143,306 121,267 103,239 92,249 110,307 111,316 104,315 84,271 73,245',
    '102,162 150,158 156,193 142,199 111,207',
    '221,160 246,162 243,200 236,215 220,208 217,198', '255,168 290,171 285,221 273,232 254,225',
    '55,210 60,206 89,273 102,335 96,336 86,293', '95,249 102,252 78,336 73,336',
    '142,288 153,293 159,336 149,336', '172,297 183,289 205,336 195,336',
    '199,285 208,279 227,299 225,304 210,292 206,301 200,304', '306,275 312,271 317,299 315,306 307,301'
  ];
  const porchToLiving = portrait.plane([205, 115], '305,620 222,846 389,896 389,632',
    '0,591 50,595 78,601 80,598 295,620 295,624 326,627 329,624 441,641 512,652 512,910 114,910 0,864', [
      '0,862 114,904 132,910 87,910 0,879',
      '426,608 445,606 468,546 510,546 512,550 512,659 493,695 488,694 494,676 437,650 435,664 430,663 440,640 450,618',
    ]);
  // Extend the same perspective through the rail. Glass, chairs and plants
  // interrupt the visible garden differently in each photograph.
  porchToLiving.garden=[portrait.points('0,852 145,910 0,910')];
  porchToGarden.garden=[landscape.points('201,204 209,192 314,174 600,183 600,336 446,336')];
  const furnishedGarden=occlude(porchToGarden,landscape.points,porchFurnitureA);
  furnishedGarden.garden=[
    '290,179 314,174 600,183 600,336 312,336 313,304 317,301 313,276 314,213 307,211 289,208',
    '245,189 256,185 255,197 244,194'
  ].map(landscape.points);
  const porchFurnitureB = [
    '0,530 39,523 41,520 117,527 122,591 131,592 131,600 154,603 179,605 189,609 191,596 144,587 112,580 110,535 170,533 168,496 222,500 222,543 246,548 245,580 230,585 226,605 214,609 212,624 201,641 201,667 196,725 186,725 189,660 192,610 161,604 156,616 149,627 140,624 135,633 125,636 129,597 123,596 126,661 116,665 107,665 71,654 39,651 6,645 0,637',
    '0,615 25,623 43,605 48,606 44,626 59,626 60,634 42,637 13,701 0,713 0,704 30,636 0,632',
    '38,643 50,647 18,735 7,737',
    '115,649 132,649 109,764 102,768 100,762',
    '20,696 117,721 115,734 16,710',
    '137,620 145,628 176,680 171,693 163,669 146,642',
    '232,509 245,512 249,548 253,552 252,576 263,582 279,517 290,511 295,512 278,598 268,615 293,671 291,678 287,674 262,620 252,639 281,723 277,728 271,720 244,649 206,633 208,624 244,639 251,620 244,613 212,603 218,594 255,603 260,592 251,586 242,584 242,568'
  ];
  const porchFiles = 'design/proposals/garden-porch/mesa-lateral/bases/';
  const porchLayouts = { actual: 'Mesa en su posición actual', lateral: 'Mesa junto a la pared', madera: 'Mesa de madera del dossier' };
  const photoDir = 'design/proposals/garden-porch/mesa-lateral/fotografias/';
  const porchPhoto = camera(630, 1122);
  const gardenPhoto = camera(420,748);
  // Small gaps in the backrests and in the olive branches. Only the lawn's
  // green channel is isolated here, leaving the leaves and chair frames intact.
  const lawnGaps={
    madera:'92,296 197,334', lateral:'237,293 292,366', actual:'59,311 109,337'
  };
  const gardenOutlines = {
    vacio:['0,354 107,306 381,282 420,308 420,418 0,385'],
    lateral:[
      '195,299 381,282 420,308 420,418 267,415 290,344 287,342 283,328 278,320 274,320 272,319 275,312 270,303 261,297 243,352 230,350 224,317 195,317',
      '67,324 107,306 143,303 143,312 138,316 103,316 75,349',
      '38,338 41,337 46,355 43,352',
      '231,355 242,357 237,372',
      '274,312 275,312 260,364 257,373',
      '0,373 18,399 0,417'
    ],
    actual:[
      '279,292 381,282 420,308 420,376 415,389 338,371 337,375 333,367 328,347 276,345',
      '173,302 206,299 206,328 204,342 174,341',
      '7,352 63,328 65,338 47,341',
      '64,327 109,308 110,338 104,338 99,326 92,327 84,320 77,326',
      '337,376 372,386 349,413',
      '377,386 414,394 404,420 394,420',
      '352,414 373,393 388,421 354,416'
    ],
    madera:[
      '0,357 6,353 107,307 115,307 120,321 108,317 100,319 111,327 90,324 89,347 75,358 70,360 45,360 0,403',
      '81,360 89,352 89,361',
      '184,299 381,282 420,308 420,418 383,418 351,362 324,362 316,349 308,348 308,325 266,329 225,325 223,348 219,349 214,361 191,361 191,349 184,348 184,336 196,332 195,328 184,331 184,322 176,319'
    ]
  };
  // Una cuadrícula de 40 × 40 cm estimada con las juntas del TA005 de 10 × 20.
  // El eje Y de la retícula sigue la profundidad del porche.
  const groutQuad = {
    salon: '385,930 545,935 585,1095 388,1087',
    jardin: '382,928 495,947 497,1076 360,1047'
  };
  // The dossier crop faces the lawn in one direction. Only the reverse view
  // includes the covered façade. The glass, folded shutters and furniture stay visible.
  const facadeQuad = '0,657 630,706 630,821 0,755';
  const emptyFacade = ['0,657 122,666 119,765 0,755',
    '448,690 630,705 630,711 612,710 606,750 599,756 578,748 572,750 574,755 597,761 591,775 568,771 563,775 575,792 577,809 446,796'];
  const porchFacade = {
    vacio: emptyFacade,
    actual: ['66,666 122,671 121,702 98,711 97,693 65,689',
      '0,666 24,676 24,680 0,676', emptyFacade[1]],
    lateral: ['0,650 122,660 119,758 0,750',
      '455,696 551,704 532,748 517,773 501,714 456,714',
      '577,704 630,707 630,811 593,808 614,742 605,740 582,716 577,715'],
    madera: ['0,658 122,667 121,702 101,702 49,725 0,745', emptyFacade[1]]
  };
  const studyWall = (outlines) => porchPhoto.plane([600,85],facadeQuad,outlines);
  // IMG_2962 at 01:35.87 has the original floor. Its shutter, chair arms and
  // skirting sit a few pixels below the corresponding page 56 photograph.
  const visitFacade = porchPhoto.plane([600,85], '0,665 630,715 630,832 0,762', [
    '64,670 121,674 120,701 93,711 92,684 64,682',
    '0,668 18,675 19,681 0,676',
    '446,701 613,714 611,748 599,749 582,746 573,748 572,753 588,758 585,781 575,781 566,786 571,792 581,802 586,809 582,821 444,800'
  ]);
  const gardenSideQuad = '0,150 189,136 195,202 0,238';
  const gardenSideEmpty = landscape.plane([290,85], gardenSideQuad,
    ['0,150 189,136 195,202 80,225 73,218 81,210 72,209 65,210 59,205 70,199 70,196 43,199 34,180 25,179 0,186',
      '0,219 8,220 15,225 0,232']);
  const gardenSideFurnished = landscape.plane([290,85], gardenSideQuad,
    ['0,150 189,136 194,194 177,198 169,197 165,190 161,188 158,191 151,192 151,163 103,164 108,204 98,206 87,210 93,207 91,204 74,209 63,209 60,198 74,196 70,192 54,193 50,185 43,186 36,178 25,179 0,186',
      '0,219 8,220 15,225 0,232']);
  const siteFacadeQuad = '0,502 512,541 512,652 0,591';
  const siteRight = '334,527 512,541 512,547 468,545 461,569 451,575 437,574 436,579 450,582 445,605 430,603 426,607 441,633 334,619';
  const siteFacade = portrait.plane([600,85],siteFacadeQuad,
    ['0,503 49,507 48,520 41,520 36,524 0,530', siteRight]);
  const siteFacadeEmpty = portrait.plane([600,85],siteFacadeQuad,
    ['0,503 49,507 48,596 0,590', siteRight]);
  function porchLayoutViews(viewName) {
    return Object.fromEntries([...Object.keys(porchLayouts), 'vacio'].map(layout => {
      if(viewName!=='planta'){
        const stem=layout+'-'+viewName;
        const photo=layout==='actual'?'design/dossier-images/current/page-56-'+(viewName==='salon'?'01':'02')+'.jpg':photoDir+stem+'.webp';
        const floor=porchPhoto.plane([40,40],groutQuad[viewName], '0,497 630,497 630,1122 0,1122');
        floor.coverage=photoDir+stem+'-mask.png';
        floor.photographic=true;
        floor.garden=(viewName==='salon'?gardenOutlines[layout]:['0,679 182,748 0,748']).map(gardenPhoto.points);
        if(viewName==='salon' && lawnGaps[layout])floor.lawnGaps=gardenPhoto.points(lawnGaps[layout]);
        floor.exterior={image:photoDir+stem+'-exterior.webp',top:(viewName==='salon'?345:680)/748};
        return [layout,{image:photo,floor,photographic:true, walls:viewName==='jardin'?[studyWall(porchFacade[layout])]:[]}];
      }
      const file=porchFiles+layout+'-'+viewName;
      return [layout,{image:file+'.jpg',floor:{cm:[100,100],quad:window.porchCalibration[viewName],
        mask:[[[0,0],[1,0],[1,1],[0,1]]],coverage:file+'-mask.png',
        garden:[camera(690,449).points('52,0 638,0 638,76 635,76 635,93 55,93 55,76 52,76')]}}];
    }));
  }
  const porch = {
    ...outdoorWall, wallLabel: 'Zócalo del porche', wallToggleLabel: 'Probar el zócalo cerámico de 85 cm', id: 'porche', name: 'Porche del jardín', level: 'Planta baja', pages: [56, 13],
    defaultShape: 'ta005', defaultColor: '7A', defaultBond: 'trabada',
    layouts: porchLayouts, defaultLayout: 'actual', initialLayout: 'lateral', furnitureToggle: 'comedor',
    // Wide views with recognizable porch landmarks. Bearings come from their
    // plan arrows; these approximate pitches distinguish eye-level and low shots.
    panoramaPhotos: [
      {image: survey+'page-23-image115.jpg', pitch: -12},
      {image: survey+'page-16-image82.jpg', pitch: -10},
      {image: 'site/video-stills/garden-porch/comedor-desde-salon.jpg', pitch: -11},
      {image: 'site/video-stills/garden-porch/comedor-desde-jardin.jpg', pitch: -8},
      {image: appraisal+'page-24-im12.jpg', pitch: -18},
      {image: survey+'page-20-image99.jpg', pitch: -12},
      {image: survey+'page-45-image207.jpg', pitch: -16},
      {image: 'site/video-stills/garden-porch/cesped.jpg', pitch: -34}
    ],
    layoutStudy: { label: 'Ver las seis sillas desde el lateral', href: '../garden-porch/mesa-lateral/index.html#seis-plazas',
      thumbnail: '../garden-porch/mesa-lateral/fotografias/seis-plazas.webp',
      angles: '../garden-porch/mesa-lateral/index.html#angulos' },
    layoutNotes: { lateral: 'Con la mesa estimada de 1,70 × 0,85 m a 90 cm de la pared, caben dos sillas a cada lado largo y una en cada cabecera. Al retirar las dos sillas de la pared 30 cm quedan unos 11 cm detrás de sus respaldos en el modelo. Confirmar las medidas de la mesa y las sillas en la casa.' },
    brief: 'Compara las tres mesas con césped o con la misma baldosa hasta el muro del fondo. La mesa lateral tiene seis plazas y se separa 90 cm de la pared en el modelo. El suelo inicial es el TA005 de la página 56 en 7A, a matajunta y con el lado largo hacia el jardín.',
    scale: 'La fachada mide 6,05 m según el plano. Se estiman 3,00 m de porche cubierto y otros 3,92 m desde el raíl hasta el muro del jardín. Confirmar ambos fondos en la casa.',
    toggles: [
      { id: 'comedor', name: 'Mesa exterior y sillas', default: true },
      { id: 'sueloContinuo', name: 'Embaldosar todo el jardín', default: false,
        hint: 'La baldosa del porche llega hasta el muro del fondo, sin raíl ni césped.' }
    ],
    views: [
      { name: 'Hacia el jardín', visitFrame: 'site/video-stills/garden-porch/comedor-desde-salon.jpg', layouts: porchLayoutViews('salon'), image: appraisal + 'page-24-im12.jpg',
        visitSource: 'Vídeo de la visita, IMG_2962 · 00:57,20. Desde la corredera se ven la mesa y el paso al césped. La página 56 propone el suelo de barro en este encuadre.',
        source: 'Foto de la tasación, pág. 24, imagen 12. La mesa de vidrio y el paso al césped sitúan este ángulo.',
        wall: gardenSideFurnished, floor: furnishedGarden,
        off: { comedor: { image: media + 'porche-desde-salon.webp', floor: porchToGarden, wall: gardenSideEmpty } } },
      { name: 'Hacia el salón', visitFrame: 'site/video-stills/garden-porch/comedor-desde-jardin.jpg', layouts: porchLayoutViews('jardin'), image: 'site/video-stills/garden-porch/vuelta.jpg',
        visitWalls: [visitFacade],
        visitSource: 'Vídeo de la visita, IMG_2962 · 01:35,87. La cámara mira desde el jardín hacia el salón. La página 56 propone el suelo de barro en este encuadre.',
        source: 'Vídeo de la visita · 01:37. La corredera del salón y el raíl sitúan la cámara en el jardín.',
        wall: siteFacade, floor: occlude(porchToLiving, portrait.points, porchFurnitureB),
        off: { comedor: { image: media + 'porche-desde-jardin.webp', floor: porchToLiving, wall: siteFacadeEmpty } } },
      { name: 'En planta', layouts: porchLayoutViews('planta'), image: 'plans/dimensioned-floor-plans.jpg',
        originalLabel: 'Plano original', source: 'Plano acotado de Villa 21 · planta baja. El dibujo acota 6,05 m de fachada. Las huellas del mobiliario son aproximadas.',
        floor: porchLayoutViews('planta').actual.floor }
    ]
  };

  const hallDoor = camera(382, 518);
  const hallStairs = camera(378, 496);
  function plaster(camera, outlines, holes = []) {
    return { mask: outlines.map(camera.points), holes: holes.map(camera.points) };
  }
  const hall = {
    id: 'vestibulo', name: 'Vestíbulo y pasillo', level: 'Planta baja', pages: [9, 55],
    defaultShape: 'hexagono', defaultColor: '2B', defaultWallShape: 'ta006', defaultWallColor: 'T2',
    defaultPaint: { walls: 'linen-white', ceiling: 'neutral-white' },
    wallDefault: false, toggleWall: true, wallLabel: 'Zócalo del pasillo', wallToggleLabel: 'Mostrar el zócalo cerámico',
    brief: 'Elige la pintura de las paredes y del techo junto a la escalera de madera. Aquí se propone prolongar el hexágono TA018 en 2B elegido para el salón y el comedor.',
    scale: 'El plano acota 3,10 m de vestíbulo y 5,30 m hasta el salón. Ancho de vestíbulo de 2,65 m en planta y paso de unos 1,35 m por proporción. Confirmar ancho libre, giro de las puertas y altura del zócalo de prueba, de 85 cm.',
    toggles: [{ id: 'rug', name: 'Alfombra de corredor · 70 × 180 cm', default: false }],
    views: [
      { name: 'Desde el vestíbulo', image: appraisal + 'page-30-im34.jpg',
        paint: {
          walls: plaster(landscape, [
            '0,0 123,0 130,5 184,0 267,0 271,81 265,82 264,88 260,87 260,95 254,97 254,104 250,105 248,117 242,119 241,127 235,130 234,142 229,144 229,158 220,162 220,176 214,179 214,197 202,204 201,222 188,231 187,248 171,262 170,289 148,312 148,336 0,336',
            '269,0 317,0 326,306 328,315 326,326 318,331 314,331 314,316 310,311 307,284 307,275 310,272 310,268 307,264 305,238 305,202 307,198 306,181 302,176 303,168 299,166 304,163 305,155 302,151 296,147 290,150 287,155 289,161 293,166 290,173 291,179 288,185 287,200 291,205 292,264 290,269 291,276 290,305 285,304 280,296',
            '369,101 454,0 546,0 532,235 512,233 505,239 501,256 477,257 478,306 465,327 380,195 374,196',
            '328,103 368,101 367,176 363,179 364,111 337,111 337,180 330,201'
          ], [
            '0,1 88,30 109,197 0,228',
            '395,99 406,96 407,147 395,145',
            '411,94 427,87 427,149 411,146',
            '456,176 476,183 475,198 456,191'
          ]),
          ceiling: plaster(landscape, [
            '319,0 453,0 369,98 329,101 328,76 321,74'
          ], [
            '357,41 363,40 368,45 364,48 357,45'
          ])
        },
        source: 'Tasación · site/photos/appraisal/page-30-im34.jpg. La escalera queda a la izquierda y el pasillo conduce al salón.',
        floor: landscape.plane([135, 530], '342,193 377,197 464,336 327,336',
          '329,336 328,322 329,299 329,253 336,253 339,244 340,221 343,205 341,201 344,196 343,191 350,188 371,187 374,194 380,196 463,336'),
        wall: landscape.plane([530, 85], '379,171 477,222 466,327 382,205',
          '379,171 477,222 475,257 478,270 474,297 473,300 466,307 461,321 382,205 379,203',
          ['463,320 473,301 477,298 476,303 473,304 464,325']),
        rug: { quad: landscape.points('352,208 375,210 389,241 354,238'), cm: [70,180] } },
      { name: 'Desde el aseo', image: media + 'pasillo-desde-aseo.jpg',
        paint: {
          walls: plaster(portrait, [
            '0,129 118,261 136,299 148,473 24,738 0,646',
            '128,292 225,291 227,418 220,415 218,311 173,312 164,316 165,426 159,427 161,409 153,408 157,397 152,383 155,360 136,361',
            '217,252 229,247 250,245 253,412 241,427 231,407 226,412',
            '239,161 245,152 263,147 291,142 352,0 416,0 347,122 337,680 304,597 282,599 262,592'
          ], [
            '46,271 82,295 88,383 61,390',
            '86,295 110,300 116,372 96,381',
            '131,387 141,385 142,399 131,400',
            '292,321 308,307 315,314 314,366 307,369 312,381 307,389 299,388 296,379 300,367 291,363',
            '318,411 335,412 336,440 320,436',
            '15,638 33,631 33,648 16,658',
            '138,317 165,316 167,349 139,351'
          ]),
          ceiling: plaster(portrait, [
            '0,0 353,0 291,143 263,147 247,153 239,163 249,174 250,246 230,248 216,252 223,263 224,291 131,295 119,264 0,128'
          ], [
            '169,225 177,221 186,224 185,230 172,232',
            '121,263 134,261 138,266 126,269',
            '135,276 146,275 148,280 137,280',
            '141,284 152,282 153,287 142,288',
            '148,293 158,290 161,295 150,296'
          ])
        },
        source: 'Recorrido de la planta baja · site/walkthroughs/IMG_2963.mp4, 00:42,8. Contracampo hacia la puerta de entrada.',
        floor: portrait.plane([135, 530], '146,479 251,480 337,704 23,749',
          '0,792 15,776 29,748 145,481 152,478 160,454 158,440 166,437 218,436 221,451 229,455 233,493 244,495 246,486 251,488 256,493 258,587 264,600 276,605 297,608 337,696 338,710 409,910 0,910'),
        wall: portrait.plane([530, 85], '30,502 145,428 145,481 30,739',
          '0,497 140,416 144,437 146,477 32,738 23,750 9,699 0,677'),
        rug: { quad: portrait.points('164,518 235,517 247,582 147,587'), cm: [70,180] } },
      { id: 'puerta', name: 'De frente a la puerta', image: media + 'puerta-frontal.webp',
        paint: {
          walls: plaster(hallDoor, [
            '0,0 382,0 382,223 371,229 363,240 357,258 351,314 350,325 338,319 333,337 321,437 285,436 309,24 0,51',
            '0,345 14,402 17,414 0,413'
          ])
        },
        source: 'Dossier, pág. 9, foto «Antes» de la fila Entrada. La hoja de madera y el fijo acristalado a su izquierda también se ven en la inspección, pág. 19, imagen 95.',
        references: [['Comparar con la puerta blanca del dossier', 'design/dossiers/villa-21-current.pdf#page=9'], ['Foto de inspección', survey+'page-19-image95.jpg']],
        note: 'La anchura de la hoja se estima en 90 cm para proyectar el suelo. La pasillera queda fuera de este encuadre.',
        floor: hallDoor.plane([90,45], '132,435 267,446 278,501 105,486',
          '0,422 124,432 133,435 267,446 285,447 321,452 324,469 339,518 0,518') },
      { id: 'escalera', name: 'Al pie de la escalera', image: media + 'pie-de-escalera.webp',
        paint: {
          walls: plaster(hallStairs, [
            '0,0 281,0 269,96 253,99 234,105 217,108 214,117 208,120 206,132 202,133 199,146 192,148 189,161 185,163 182,180 178,181 176,198 169,201 167,219 160,222 158,243 150,249 147,268 138,277 135,300 128,309 126,330 117,345 116,368 10,496 0,496',
            '284,0 355,0 316,252 310,286 300,370 294,381 288,382 285,375 284,367 283,359 285,332 286,328 287,321 289,296 294,255 299,242 299,224 304,220 302,211 299,206 306,201 308,194 306,188 297,185 288,188 284,193 284,199 290,205 287,211 287,217 282,221 280,238 282,253 278,281 269,326 264,353 259,359 250,356 246,347',
            '349,148 378,131 378,309 346,260'
          ], [
            '0,0 32,0 63,21 84,226 0,250'
          ]),
          ceiling: plaster(hallStairs, [
            '356,0 378,0 378,131 349,148 339,161'
          ], [
            '368,55 378,51 378,63 365,64 364,60'
          ])
        },
        source: 'Dossier, pág. 9, foto «Antes» de la fila Escalera. El primer peldaño y el arranque de la barandilla se reconocen también en IMG_2963 a 01:07.',
        references: [['Ver la escalera propuesta en el dossier', 'design/dossiers/villa-21-current.pdf#page=9'], ['Ver el tramo en el vídeo', 'site/walkthroughs/IMG_2963.mp4#t=67']],
        note: 'El revestimiento se prueba en el suelo del vestíbulo. Los peldaños conservan la madera.',
        floor: hallStairs.plane([95,60], '115,375 289,400 277,483 50,437',
          '12,496 117,374 285,403 299,391 299,369 312,363 314,300 320,297 318,287 319,280 325,279 329,263 337,263 346,276 378,318 378,496') },
      { id: 'eje', name: 'Desde el salón hacia la entrada', image: media + 'eje-desde-salon.jpg',
        paint: {
          walls: plaster(portrait, [
            '113,276 132,295 141,395 144,419 132,440',
            '137,300 195,300 196,312 169,312 169,399 162,399 161,386 154,385 154,348 142,349',
            '195,259 209,249 209,196 279,195 280,533 226,536 222,460 204,464'
          ], [
            '207,335 215,333 216,361 208,361',
            '209,368 216,365 217,377 210,378',
            '142,317 163,316 165,341 143,343'
          ]),
          ceiling: plaster(portrait, [
            '108,175 278,182 278,193 209,191 207,246 193,247 186,251 194,260 195,297 137,297 114,273'
          ], [
            '160,270 167,267 170,271 166,277 161,277',
            '132,282 139,281 142,284 137,288',
            '140,289 147,287 149,291 142,293',
            '149,295 155,292 159,296 153,299'
          ])
        },
        source: 'Vídeo de la visita, IMG_2963 · 00:00,60. Las dos hojas acristaladas del salón enmarcan el pasillo hasta la puerta de entrada.',
        note: 'El encuentro entre el suelo del salón y el del pasillo se sitúa aproximadamente a la altura del pie de la hoja acristalada izquierda y su encuentro con la hoja derecha.',
        floor: portrait.plane([135,530], '153,405 198,405 279,541 126,550',
          '154,675 134,440 148,423 154,419 166,403 199,404 202,465 217,475 224,540 278,535 304,600 308,650 311,675 294,672 284,669 279,658 275,656 274,664 270,670 268,676'),
        rug: { quad: portrait.points('158,438 191,438 196,485 148,486'), cm: [70,180] } }
    ]
  };

  const balconyA = camera(577, 433);
  const balconyB = camera(550, 412);
  const balconyFloorA = balconyA.plane([100, 100], '300,257 371,260 353,349 251,330',
    '174,433 190,402 180,320 191,318 216,299 218,272 242,255 253,259 260,258 263,253 260,251 272,253 279,258 311,259 314,254 438,265 476,433', [
      '255,260 261,256 273,254 279,256 273,261 264,263'
    ]);
  const balconyFloorB = balconyB.plane([100, 100], '149,249 208,244 260,327 139,345',
    '121,412 140,248 216,241 215,250 222,252 227,249 230,284 280,283 283,288 290,290 295,305 316,332 337,328 339,324 365,317 421,358 434,368 427,371 434,378 497,361 502,370 548,402 550,401 550,412');
  // El aluminio del tendedero pasa por delante del suelo en el contracampo.
  const dryingLines = [
    '126,294 205,293 210,296 128,299', '200,294 209,293 220,322 216,326',
    '212,315 218,318 251,412 246,412', '129,297 131,298 110,412 108,412',
    '148,297 150,297 147,412 146,412', '166,297 168,297 178,412 176,412',
    '184,297 186,297 209,412 207,412'
  ];
  const balcony = {
    ...outdoorWall, id: 'terraza-dormitorios', name: 'Terraza de dormitorios', level: 'Planta primera', pages: [13],
    defaultShape: 'cuadrado', defaultColor: '10B',
    brief: 'Un cuadrado color arena recoge el tono claro de la terraza de lectura de la página 13. El tendedero se desmonta en la simulación para ver el espacio disponible junto al pretil. Se conservan el toldo, las mallorquinas y la unidad de climatización.',
    scale: 'Fachada compartida de 6,05 m, con tramos de 2,90 y 3,15 m en el plano. El vuelo se estima en unos 2,00 m. Comprobar el fondo libre frente a la unidad exterior con las mallorquinas abiertas.',
    toggles: [{ id: 'tendedero', name: 'Tendedero de barandilla', default: true }],
    views: [
      { name: 'Desde el dormitorio', image: survey + 'page-12-image66.jpg',
        source: 'Inspección de la vivienda · site/photos/building-survey/page-12-image66.jpg. El pretil tras el tendedero se reconstruye al quitarlo.',
        walls: [
          balconyA.plane([140, 10], '316,247 437,257 438,265 314,254', '316,247 437,257 438,265 314,254'),
          balconyA.plane([200, 10], '437,257 480,433 476,433 438,265', '437,257 480,433 476,433 438,265'),
          balconyA.plane([32, 10], '264,247 311,249 311,258 279,258', '264,247 285,249 309,249 309,255 281,256 276,253 263,251'),
        ],
        floor: balconyFloorA,
        off: { tendedero: { image: media + 'tendedero-desde-puerta.webp' } } },
      { name: 'Desde el extremo opuesto', image: survey + 'page-16-image83.jpg',
        source: 'Inspección de la vivienda · site/photos/building-survey/page-16-image83.jpg. Vista de vuelta bajo el toldo. La versión despejada reconstruye las zonas bajo las varillas.',
        walls: [
          balconyB.plane([140, 10], '140,240 214,235 215,241 140,248', '140,240 214,235 215,241 140,248'),
          balconyB.plane([32, 10], '315,324 360,310 365,317 316,332', '315,324 359,311 359,317 338,324 336,327 316,332'),
          balconyB.plane([50, 10], '501,358 550,388 550,402 502,370', '501,358 550,388 550,402 502,370')
        ],
        floor: occlude(balconyFloorB, balconyB.points, dryingLines),
        off: { tendedero: { image: media + 'tendedero-desde-fondo.webp', floor: balconyFloorB } } }
    ]
  };

  const roofFloor = landscape.plane([315, 150], '296,148 554,179 593,253 145,207',
    '0,262 293,148 551,181 555,182 582,239 587,243 600,272 600,336 0,336');
  const roofSkirting = [
    landscape.plane([315,10], '0,250 297,141 298,148 0,263', '0,250 297,141 298,148 0,263'),
    landscape.plane([290,10], '298,141 553,165 552,178 298,148', '298,141 553,165 552,178 298,148'),
  ];
  const hoseOutline = ['507,169 510,160 518,150 529,144 539,145 547,148 551,155 546,170 539,178 533,182 527,180 527,176 520,178 514,179 508,177'];
  const roof = {
    ...outdoorWall, id: 'terraza-buhardilla', name: 'Terraza de la buhardilla', level: 'Buhardilla', pages: [13],
    defaultShape: 'ta002', defaultColor: '10B',
    brief: 'La lámina 13 plantea dos butacas bajo el faldón. El cuadrado de 20 × 20 cm en arena clara permite estudiar ese rincón al sol. La manguera se puede ocultar en la vista general. El desagüe queda visible en el detalle del otro extremo.',
    scale: 'Rectángulo de 6,05 × 3,15 m en el plano. El suelo sigue el pie de los muros y la guía de la corredera. Medir el vuelo del alero y el espacio útil de paso antes de colocar butacas.',
    toggles: [{ id: 'manguera', name: 'Carro de manguera', default: true }],
    views: [
      { name: 'Desde la corredera', image: appraisal + 'page-28-im28.jpg',
        source: 'Tasación · site/photos/appraisal/page-28-im28.jpg. La versión sin el carro reconstruye el suelo y el pie del muro.',
        walls: [roofSkirting[0], occlude(roofSkirting[1], landscape.points, hoseOutline)],
        floor: occlude(roofFloor, landscape.points, hoseOutline),
        off: { manguera: { image: media + 'manguera.webp', floor: roofFloor, walls: roofSkirting } } },
      { name: 'Hacia el desagüe', image: survey + 'page-12-image65.jpg',
        source: 'Inspección de la vivienda · site/photos/building-survey/page-12-image65.jpg. Detalle del encuentro con el sumidero. La manguera queda fuera del encuadre.',
        walls: [
          surveyLiving.plane([315, 10], '0,310 408,208 408,220 0,326', '0,310 408,208 408,220 0,326'),
          surveyLiving.plane([160, 10], '411,208 630,272 630,286 408,220', '411,208 630,272 630,286 408,220')
        ],
        floor: surveyLiving.plane([120, 120], '248,263 365,232 506,304 365,366',
          '0,326 408,220 630,286 630,473 0,473', ['367,232 386,227 403,232 397,237 383,240 369,237']) }
    ]
  };

  window.houseRooms.push(living, entrance, porch, hall, balcony, roof);
})();
