// Contours were traced on proportional proofs of the survey photographs.
// A calibration quad describes a rectangular part of the floor in centimetres.
// It may extend behind furniture; the independent mask follows visible floor only.
(() => {
  const media = 'design/proposals/house/media/bedrooms/';
  const archive = 'site/video-stills/';
  const frame = (width, height) => coordinates => coordinates.trim().split(/\s+/).map(pair => {
    const [x, y] = pair.split(',').map(Number);
    return [x / width, y / height];
  });
  const portrait = frame(360, 640);
  const surveyChild = frame(640, 483);
  const surveyOffice = frame(640, 480);
  const appraisalGuest = frame(640, 358);

  function plaster(points, mask, holes = []) {
    return { mask: mask.map(points), holes: holes.map(points) };
  }

  function plane(points, cm, calibration, mask, holes = []) {
    return { cm, quad: points(calibration), ...plaster(points, mask, holes) };
  }
  // Corners project the stated textile dimensions through the adjoining floor's homography.
  function rug(points, cm, corners, color) {
    return { cm, quad: points(corners), color };
  }
  const bedspread = { id: 'linen', name: 'Colcha de lino crudo', default: false };
  function bedroom(info) {
    return { level: 'Primera planta', toggleWall: true, wallDefault: false,
      defaultWallShape: 'ta006', defaultWallColor: 'T2', wallLabel: 'Zócalo del paso',
      wallToggleLabel: 'Probar el zócalo cerámico de 35 cm', defaultShape: 'hexagono', defaultColor: '1A', ...info };
  }

  const childDoor = archive + 'bedrooms/infantil-original.jpg';
  const childWardrobe = media + 'infantil-hacia-pasillo.jpg';
  const childRoomFloor = plane(portrait, [85, 80], '105,473 264,504 279,632 63,574', [
    '195,366 208,367 215,364 218,365 220,367 220,376 268,381 270,397 298,400 302,417 309,418 311,430 317,434 360,587 360,640 0,640 0,519 100,537 104,543 132,549 142,543 149,532 152,536 161,528 184,444 201,422 199,404 200,397',
  ]);
  const childWardrobeFloor = plane(portrait, [120, 80], '83,479 255,453 346,531 88,591', [
    '39,485 142,477 142,501 149,504 151,518 161,537 360,501 360,546 225,569 199,572 186,581 187,606 190,640 0,640 0,613 40,524',
  ]);
  const childDeskRug = portrait('0,529 78,541 23,640 0,640');
  const childWardrobeRug = portrait('220,547 360,522 360,548 225,566');

  window.houseRooms.push(
    bedroom({
      id: 'principal', name: 'Dormitorio principal', pages: [58, 57],
      planBox: [655, 218, 761, 356], inspiration: 'design/dossier-images/current/page-58-02.jpg',
      brief: 'Panal arena desde el vestidor hasta la terraza. La pieza de lana propuesta queda bajo la cama y asoma por los laterales y los pies.',
      scale: 'Crujía de 3,15 × 4,45 m en el plano, con el armario incluido en el fondo. Comprobar el hueco útil entre la cama y la cómoda antes de encargar la alfombra.',
      toggles: [{ id: 'rug', name: 'Alfombra de lana de 200 × 250 cm', default: false }, bedspread],
      views: [
        {
          name: 'Hacia el cabecero', image: archive + 'primary-bedroom/lado-cama.jpg',
          paint: {
            walls: plaster(portrait, ['0,39 227,0 360,0 360,406 354,398 342,381 337,374 326,369 297,362 295,322 324,316 318,298 309,280 300,277 287,277 278,281 270,303 268,311 278,316 291,317 285,361 245,362 244,321 243,298 13,280 10,296 0,296'], [
              '33,102 188,88 187,271 51,265',
              '258,84 284,81 282,109 257,111'
            ]),
            ceiling: plaster(portrait, ['0,0 223,0 0,39'])
          },
          source: 'Vídeo IMG_2968, 1:31 · site/video-stills/primary-bedroom/lado-cama.jpg',
          overlays: { linen: { image: media + 'lino-principal-cabecero.webp', rect: [0, 0.5582417582, 0.65234375, 0.4417582418] } },
          floor: plane(portrait, [90, 120], '154,438 356,471 401,668 102,611', [
            '238,458 247,457 252,451 327,468 329,476 337,479 342,469 349,471 355,475 360,480 360,640 191,640 204,573 218,483 225,461 234,453',
          ]),
          rug: rug(portrait, [200, 250], '-224.1,431.3 257,514 230,2092 -1516,1384', '#c4b397'),
        },
        {
          name: 'Desde la terraza hacia el vestidor', image: archive + 'primary-bedroom/desde-ventana.jpg',
          paint: {
            walls: plaster(portrait, ['0,117 67,144 227,129 229,173 287,172 360,56 360,128 338,305 346,312 360,323 360,328 339,326 337,314 333,308 326,308 321,316 321,322 315,326 315,335 319,357 316,381 285,319 286,192 279,200 240,202 239,307 228,307 227,332 112,327 112,317 89,315 83,289 90,285 84,270 73,269 68,272 65,285 75,289 79,313 53,307 46,290 0,306 0,286 11,282 0,214'], [
              '292,209 301,205 299,246 291,244',
              '303,204 319,199 316,250 302,248'
            ]),
            ceiling: plaster(portrait, ['0,0 360,0 360,56 287,172 229,173 227,129 67,144 0,117'], ['107,4 115,5 131,15 143,68 143,81 140,87 153,92 214,120 169,114 145,108 140,111 122,113 112,111 106,105 42,110 95,99 105,93 112,86'])
          },
          source: 'Vídeo IMG_2968, 3:05 · site/video-stills/primary-bedroom/desde-ventana.jpg',
          wall: plane(portrait, [137, 35], '283,286 319,339 316,391 282,315', ['283,286 317,337 316,353 320,359 316,392 282,315']),
          overlays: { linen: { image: media + 'lino-principal-desde-terraza.webp', rect: [0, 0.5131868132, 0.669921875, 0.4076923077] } },
          floor: plane(portrait, [160, 90], '37,400 273,445 307,625 -117,544', [
            '231,316 282,315 316,392 315,401 295,593 293,601 299,608 305,640 0,640 0,540 26,544 28,549 42,549 47,552 65,551 70,555 103,559 110,561 115,560 119,567 125,568 125,558 132,561 134,567 152,565 165,567 174,574 185,582 190,588 197,587 202,573 210,570 221,540 227,524 236,538 240,535 235,510 234,472 236,413 232,365',
          ]),
          rug: rug(portrait, [250, 200], '8.84,317.26 246.42,362.52 274.39,611.96 -376.18,487.69', '#c4b397'),
        },
        {
          name: 'Del vestidor a la terraza', image: archive + 'primary-bedroom/hacia-cama.jpg',
          paint: {
            walls: plaster(portrait, ['0,0 138,0 233,157 236,160 236,188 238,200 247,208 242,278 240,279 240,307 233,317 224,317 224,325 219,324 216,336 210,338 210,346 226,340 226,390 95,640 0,640 0,319 100,300 90,162 0,120'], [
              '131,182 176,200 179,284 136,294',
              '215,188 242,207 242,303 216,319'
            ]),
            ceiling: plaster(portrait, ['138,0 360,0 360,165 261,178 256,177 256,169 247,166 239,163 233,157'])
          },
          source: 'Vídeo IMG_2968, 1:24 · site/video-stills/primary-bedroom/hacia-cama.jpg',
          note: 'Desde el vestidor solo se ve el extremo de la colcha junto a la terraza.',
          wall: plane(portrait, [180, 35], '97,537 224,365 223,403 98,640', ['47,640 223,366 223,383 226,389 223,403 98,640']),
          overlays: { linen: { image: media + 'lino-principal-desde-vestidor.webp', rect: [0.822265625, 0.5175824176, 0.177734375, 0.2285714286] } },
          floor: plane(portrait, [50, 55], '187,542 308,572 311,656 167,609', [
            '98,640 223,403 228,390 237,389 242,381 246,374 248,369 274,375 281,367 286,360 298,358 300,375 301,385 304,397 305,451 308,462 319,470 339,475 354,477 341,607 338,640',
          ]),
          rug: rug(portrait, [250, 200], '280.21,389.22 805.91,429.82 1339.79,687.11 273.11,494.46', '#c4b397'),
        },
      ],
    }),
    bedroom({
      id: 'infantil', wallLabel: 'Frente del escritorio', wallToggleLabel: 'Probar cerámica bajo la ventana', name: 'Dormitorio infantil', pages: [59, 57],
      planBox: [563, 218, 653, 356], inspiration: 'design/dossier-images/current/page-59-02.jpg',
      brief: 'El escritorio se conserva bajo la ventana. La alfombra amarilla que asoma junto a la cama se puede retirar para ver el panal junto al armario.',
      scale: 'Dormitorio 1 del plano. El tramo de 2,90 × 4,25 m incluye el armario. Comprobar el fondo del escritorio y el paso libre al pie de cama.',
      toggles: [{ id: 'rug', name: 'Alfombra amarilla existente', default: true }, bedspread],
      views: [
        {
          name: 'Desde la entrada', image: childDoor,
          paint: {
            walls: plaster(portrait, [
              '0,108 36,122 52,291 46,292 43,288 36,269 24,268 20,270 12,289 14,294 26,297 0,308',
              '110,272 251,271 251,295 112,294',
              '315,131 335,96 348,40 360,0 360,375 351,360 346,359 345,357 345,349 347,343 346,342 346,329 344,326 347,323 347,318 346,317 331,316 330,311 333,309 334,306 333,304 319,302 318,300 321,297 321,294 310,292 314,291 316,289 316,288 308,286 310,283 309,281 309,280 316,224',
              '320,375 360,379 360,571 315,429'
            ], [
              '326,164 342,159 339,228 325,231',
              '346,180 360,174 360,254 343,251'
            ]),
            ceiling: plaster(portrait, ['0,0 357,0 349,28 330,38 318,65 309,95 268,108 92,125 36,125 0,109'], [
              '0,0 32,0 27,26 19,35 0,49',
              '44,0 137,0 126,24 112,42 108,47 113,60 147,84 201,108 139,88 98,54 86,52 72,54 56,49 41,41 27,26'
            ])
          },
          source: 'Vídeo IMG_2967, 0:05 · site/video-stills/bedrooms/infantil-original.jpg',
          note: 'Al retirar la alfombra se reconstruye únicamente el pavimento que tapaba.',
          wall: plane(portrait, [130, 23], '110,271 250,271 250,293 111,293', ['110,271 250,271 250,293 111,293']),
          overlays: { linen: { image: media + 'lino-infantil-desde-entrada.webp', rect: [0, 0.5417582418, 0.564453125, 0.3142857143] } },
          floor: { ...childRoomFloor, holes: [childDeskRug] },
          off: { rug: { image: media + 'infantil-entrada-sin-alfombra.webp', floor: childRoomFloor } },
        },
        {
          name: 'Del escritorio hacia el pasillo', image: childWardrobe,
          paint: {
            walls: plaster(portrait, ['0,114 139,126 140,103 155,97 360,122 360,157 181,143 185,517 360,492 360,495 162,528 153,517 149,200 0,195']),
            ceiling: plaster(portrait, ['0,0 360,0 360,122 155,97 140,103 139,126 0,114'])
          },
          source: 'Vídeo IMG_2967, 0:38 · vista hacia la puerta y el armario',
          note: 'Solo entra en el encuadre una esquina de la colcha. Al retirar la alfombra se reconstruye el suelo que tapaba.',
          overlays: { linen: { image: media + 'lino-infantil-desde-escritorio.webp', rect: [0.5078125, 0.8505494505, 0.4921875, 0.1494505495] } },
          floor: { ...childWardrobeFloor, holes: [childWardrobeRug] },
          off: { rug: { image: media + 'infantil-pasillo-sin-alfombra.webp', floor: childWardrobeFloor } },
        },
        {
          name: 'Cama y escritorio', image: 'site/photos/building-survey/page-32-image151.jpg',
          paint: {
            walls: plaster(surveyChild, [
              '0,0 90,0 201,39 202,73 215,210 204,242 195,243 184,218 173,214 163,216 150,235 148,243 161,248 90,275 55,271 26,272 0,277 0,245 97,231 81,62 0,44',
              '279,220 468,228 467,264 280,249',
              '568,49 586,38 607,0 640,0 640,483 626,483 624,439 618,428 607,406 605,404 607,400 598,378 599,363 594,358 601,351 600,346 598,342 581,339 581,330 580,329 581,328 576,323 582,321 583,313 579,310 571,309 571,303 563,302 564,301 563,296 565,293 565,289 562,286 563,284 560,283 557,280 553,279 561,276 560,272 550,267 549,264 553,261 550,255 552,245 545,244 551,190'
            ], [
              '584,104 606,93 598,192 580,185',
              '605,139 639,129 627,254 600,241'
            ]),
            ceiling: plaster(surveyChild, ['92,0 492,0 486,10 269,38 264,29 253,28 252,43 228,45 206,40'])
          },
          source: 'Inspección de la vivienda, pág. 32 · site/photos/building-survey/page-32-image151.jpg',
          note: 'La alfombra existente queda fuera de este encuadre.',
          wall: plane(surveyChild, [130, 23], '280,221 468,230 466,259 281,249', ['280,221 468,230 466,259 281,249']),
          overlays: { linen: { image: media + 'lino-infantil-vista-general.webp', rect: [0, 0.6558891455, 0.6045296167, 0.3441108545] } },
          floor: plane(surveyChild, [75, 65], '344,360 462,386 473,486 313,444', [
            '378,365 381,374 387,375 391,371 389,365 401,358 417,356 417,380 484,391 489,419 525,426 529,446 541,451 544,464 543,469 550,472 550,483 365,483 379,454 382,407 382,379',
          ]),
        },
      ],
    }),
    bedroom({
      id: 'invitados', name: 'Dormitorio de invitados', pages: [60, 57],
      planBox: [563, 611, 653, 706], inspiration: 'design/dossier-images/current/page-60-03.jpg',
      brief: 'Las camas gemelas comparten un paso junto al espejo y el radiador. La pasillera propuesta deja vistos los encuentros de la baldosa con el rodapié.',
      scale: 'Dormitorio 3 del plano, en el extremo del rellano. Tramo dibujado de 2,90 × 3,40 m. Verificar el ancho del paso y el giro de la puerta para la pasillera.',
      toggles: [{ id: 'rug', name: 'Pasillera de lino de 55 × 140 cm', default: false }],
      views: [
        {
          name: 'Entrada junto a las camas', image: archive + 'bedrooms/invitados-original.jpg',
          paint: {
            walls: plaster(portrait, [
              '0,0 37,0 125,145 165,153 167,164 169,296 197,292 195,285 290,285 290,294 324,296 326,161 331,159 333,151 339,148 330,317 156,321 156,371 147,371 147,356 151,324 149,316 139,312 144,305 144,300 138,298 133,301 131,298 127,300 126,296 130,219 101,192 99,194 110,333 127,319 125,329 107,348 109,356 119,356 125,414 93,525 80,401 77,390 84,393 89,385 89,376 85,376 81,380 77,378 37,52',
              '348,0 360,0 360,640 320,640 309,610'
            ]),
            ceiling: plaster(portrait, ['37,0 348,0 339,148 333,151 166,150 125,145'], ['284,63 294,59 304,60 308,67 314,63 328,51 341,50 345,54 339,80 329,99 317,112 339,118 340,132 315,131 309,126 301,133 289,136 279,132 267,131 212,143 265,125 274,120 282,109 293,96 294,84 286,83'])
          },
          source: 'Vídeo IMG_2964, 0:04 · site/video-stills/bedrooms/invitados-original.jpg',
          wall: plane(portrait, [140, 35], '91,453 144,349 144,373 94,529', ['85,486 124,372 124,405 128,410 129,425 97,521 94,529']),
          floor: plane(portrait, [95, 100], '136,411 226,412 253,563 83,545', [
            '146,373 190,373 192,397 196,402 198,421 199,426 198,458 200,476 200,506 213,511 219,512 223,526 228,525 231,515 235,524 240,525 246,519 250,526 261,527 269,524 274,516 280,513 286,526 290,530 296,525 297,519 308,520 312,523 307,600 317,640 87,640 93,542 94,528 99,518 129,425 136,417 141,410',
          ]),
          rug: rug(portrait, [55, 140], '152.86,392.53 198.29,392.46 198.92,591.62 92.36,577.95', '#bfa986'),
        },
        {
          name: 'Desde la ventana hacia el espejo', image: media + 'invitados-desde-ventana.jpg',
          paint: {
            walls: plaster(portrait, [
              '0,0 360,0 360,73 191,13 188,13 179,304 185,301 182,311 173,316 159,317 152,321 150,332 155,340 190,346 225,334 224,420 0,527',
              '310,327 323,321 325,314 345,308 359,305 360,305 360,383 341,377 306,397'
            ])
          },
          source: 'Vídeo IMG_2964, 0:21 · paso de los pies de cama',
          wall: plane(portrait, [150, 35], '0,448 224,377 224,433 0,532', ['0,448 222,377 220,425 224,432 0,532']),
          floor: plane(portrait, [65, 110], '233,444 320,405 376,486 218,566', [
            '0,532 224,433 232,432 236,429 241,429 303,400 306,393 338,379 360,389 360,482 347,481 340,480 325,477 317,481 302,489 292,494 279,507 261,513 246,524 231,530 208,546 191,554 155,578 123,592 103,608 83,619 67,630 58,640 0,640',
          ]),
          rug: rug(portrait, [140, 55], '59.90,536.36 288.26,432.42 300.91,475.06 -13.78,626.30', '#bfa986'),
        },
        {
          name: 'Vista general de las dos camas', image: 'site/photos/appraisal/page-27-im24.jpg',
          paint: {
            walls: plaster(appraisalGuest, [
              '0,0 70,0 93,24 97,116 60,112 109,358 55,358 0,207',
              '93,24 145,34 148,38 172,228 209,223 209,216 308,200 312,203 339,198 336,64 334,59 341,58 339,50 381,48 552,0 629,0 595,281 429,226 365,205 355,205 161,257 149,260 145,253 136,248 126,249 118,251 115,256 118,249 110,247 101,250 95,226 93,119'
            ], ['404,101 481,90 477,194 406,182']),
            ceiling: plaster(appraisalGuest, ['70,0 552,0 381,48 339,50 146,34 93,24'], ['339,0 347,0 354,15 372,9 381,0 413,0 386,16 369,24 356,25 361,30 392,37 372,41 357,38 351,43 334,44 324,41 319,37 287,37 256,34 303,33 323,22 332,19'])
          },
          source: 'Tasación, pág. 27 · site/photos/appraisal/page-27-im24.jpg',
          floor: plane(appraisalGuest, [130, 100], '125,346 263,290 330,333 123,424', [
            '167,330 197,319 206,318 208,328 212,342 218,351 220,358 168,358',
            '390,278 402,274 413,274 413,277 393,285',
          ]),
          rug: rug(appraisalGuest, [55, 140], '144.82,318.77 196.31,298.32 244.19,365.22 156.73,403.44', '#bfa986'),
        },
      ],
    }),
    bedroom({
      id: 'flexible', wallLabel: 'Frente del escritorio', wallToggleLabel: 'Probar cerámica bajo la ventana', name: 'Despacho y cuarto flexible', pages: [61, 57],
      planBox: [655, 504, 761, 611], inspiration: 'design/dossier-images/current/page-61-02.jpg',
      brief: 'La mesa de trabajo y sus estanterías ocupan la pared de la ventana. Una alfombra estrecha junto al armario permite mantener despejado el frente del escritorio.',
      scale: 'Dormitorio 2 del plano, frente a la escalera. Tramo de 3,15 × 3,45 m. Medir el paso entre la cama y las hojas del armario antes de colocar la alfombra.',
      toggles: [{ id: 'rug', name: 'Alfombra de algodón de 45 × 120 cm', default: false }, bedspread],
      views: [
        {
          name: 'Umbral del despacho', image: archive + 'bedrooms/flexible-original.jpg',
          paint: {
            walls: plaster(portrait, ['16,84 73,96 237,113 299,99 299,106 255,118 249,273 233,274 228,265 224,261 220,262 211,275 210,277 68,287 53,128 40,125 31,126'], ['103,170 181,173 183,253 110,257']),
            ceiling: plaster(portrait, ['0,0 332,0 320,63 299,99 237,113 73,96 16,84'], ['190,22 207,20 228,19 232,24 230,30 226,33 227,58 233,63 255,52 306,13 325,3 328,8 322,27 291,55 253,74 240,76 241,84 234,93 217,96 204,90 201,81 139,73 115,65 186,72 199,69 212,56 212,42 207,35'])
          },
          source: 'Vídeo IMG_2965, 0:01 · site/video-stills/bedrooms/flexible-original.jpg',
          overlays: { linen: { image: media + 'lino-flexible-umbral.webp', rect: [0.26171875, 0.4802197802, 0.54296875, 0.2637362637] } },
          floor: plane(portrait, [110, 110], '74,411 215,382 254,507 63,574', [
            '66,371 91,369 96,378 99,393 108,409 113,437 123,452 128,474 136,473 143,465 151,464 155,469 160,466 164,461 171,465 178,463 181,454 188,455 195,458 201,454 205,446 214,447 219,450 222,447 225,437 234,440 239,447 244,445 246,438 253,436 264,442 269,438 271,433 278,437 260,640 66,640 83,511 76,454',
          ]),
          rug: rug(portrait, [45, 120], '55.85,380.10 115.10,369.75 120.71,507.73 36.99,533.43', '#bdad95'),
        },
        {
          name: 'Desde el lateral de la cama', image: 'site/photos/building-survey/page-32-image152.jpg',
          paint: {
            walls: plaster(surveyOffice, [
              '0,46 216,100 221,262 205,266 200,263 193,260 186,259 175,265 170,272 0,327 0,282 126,257 111,149 0,140',
              '277,251 432,272 435,240 436,300 276,271',
              '573,0 640,0 640,480 579,480 538,388 529,378 534,346 525,319'
            ], ['586,163 640,123 640,207 623,298 572,266']),
            ceiling: plaster(surveyOffice, ['0,0 573,0 568,20 465,47 266,102 256,99 243,97 236,99 227,108 216,100 0,46'], ['96,0 315,0 337,0 339,16 309,27 263,43 232,47 220,44 214,53 204,59 183,58 166,52 155,39 158,30 145,22 119,14'])
          },
          source: 'Inspección de la vivienda, pág. 32 · site/photos/building-survey/page-32-image152.jpg',
          note: 'La alfombra propuesta junto al armario queda fuera de este encuadre.',
          wall: plane(surveyOffice, [129, 23], '278,248 433,272 432,300 276,270', ['278,248 433,272 432,300 276,270']),
          overlays: { linen: { image: media + 'lino-flexible-escritorio.webp', rect: [0, 0.7109375, 0.541015625, 0.2890625] } },
          floor: plane(surveyOffice, [80, 90], '290,370 404,409 443,517 271,449', [
            '229,346 302,375 309,375 306,369 319,367 322,362 329,363 325,369 320,377 326,380 322,393 325,402 330,400 334,389 341,382 349,382 360,392 362,400 367,402 370,400 365,390 373,390 383,385 383,409 446,433 446,480 345,480 339,468 336,438 331,423 326,410 321,399 308,394 291,387 276,377',
          ]),
        },
        {
          name: 'Paso junto al armario', image: media + 'flexible-frente-armario.jpg',
          paint: {
            walls: plaster(portrait, ['230,48 240,97 302,95 360,47 360,362 347,362 339,364 280,357 233,348 230,349 229,383 217,404'], ['260,125 272,124 270,147 259,149']),
            ceiling: plaster(portrait, ['204,0 360,0 360,47 302,95 240,97 230,48'])
          },
          source: 'Vídeo IMG_2965, 0:38 · lateral de la cama y hojas del armario',
          note: 'En este encuadre se ve la caída lateral de la colcha junto a la mesilla.',
          overlays: { linen: { image: media + 'lino-flexible-frente-armario.webp', rect: [0.802734375, 0.6252747253, 0.197265625, 0.3747252747] } },
          floor: plane(portrait, [50, 95], '212,479 295,499 322,672 132,657', [
            '214,481 265,495 271,497 288,501 291,508 293,557 299,579 295,593 301,640 145,640',
          ]),
          rug: rug(portrait, [45, 120], '212.37,482.71 289.21,500.98 329.50,846.93 42.66,873.30', '#bdad95'),
        },
      ],
    }),
    bedroom({
      id: 'vestidor', name: 'Vestidor', pages: [57, 58],
      planBox: [655, 360, 761, 412], inspiration: 'design/dossier-images/current/page-57-02.png',
      brief: 'El panal conecta el baño y el dormitorio principal. La pequeña alfombra de fibra vegetal se sitúa frente a las puertas del armario.',
      scale: 'El plano acota 1,50 m de fondo en el vestidor de la suite. Medir la luz entre los frentes, el asiento y las dos puertas antes de colocar la alfombra.',
      toggles: [{ id: 'rug', name: 'Alfombra de yute de 55 × 90 cm', default: false }],
      views: [
        {
          name: 'Desde la puerta hacia los armarios', image: media + 'vestidor-desde-puerta.jpg',
          paint: {
            walls: plaster(portrait, ['44,54 116,0 122,0 246,102 360,65 360,104 246,129 234,377 230,376 240,131 137,60 146,430 138,439 79,407']),
            ceiling: plaster(portrait, [
              '39,0 116,0 44,54',
              '122,0 360,0 360,65 246,102'
            ], ['270,0 346,0 340,9 328,15 312,19 294,19 279,13'])
          },
          source: 'Vídeo IMG_2968, 0:03 · encuentro de los dos frentes de armario',
          wall: plane(portrait, [43, 35], '77,358 137,385 138,446 81,417', ['77,358 137,385 138,446 81,417']),
          floor: plane(portrait, [110, 85], '151,442 238,382 376,425 288,504', [
            '82,418 139,447 232,378 319,403 313,429 309,435 313,436 317,430 322,407 354,421 355,431 359,432 360,431 360,640 102,640',
          ]),
          rug: rug(portrait, [55, 90], '146.52,454.38 193.68,421.36 345.61,480.93 297.40,526.20', '#ba9e72'),
        },
        {
          name: 'Desde el dormitorio hacia el baño', image: media + 'vestidor-hacia-bano.jpg',
          paint: {
            walls: plaster(portrait, [
              '0,116 54,154 360,91 360,184 238,196 228,484 198,476 207,194 109,201 109,392 105,385 92,377 77,374 62,376 60,378 57,177 0,154',
              '60,402 75,392 89,392 95,394 98,420 73,424 61,431',
              '102,401 108,411 109,425 104,422'
            ]),
            ceiling: plaster(portrait, ['0,0 360,0 360,91 54,154 0,116'], ['27,0 76,0 91,8 105,25 112,45 114,58 110,68 102,76 86,77 67,73 51,65 39,52 30,39 24,25 24,10'])
          },
          source: 'Vídeo IMG_2968, 3:28 · puerta del baño y silla del vestidor',
          wall: plane(portrait, [24, 35], '202,443 228,448 227,492 200,481', ['202,443 228,448 227,492 200,481']),
          floor: plane(portrait, [115, 90], '94,464 256,505 257,652 17,578', [
            '0,486 30,471 30,494 34,515 39,517 40,509 38,494 40,473 99,461 107,462 112,470 115,482 115,491 120,491 121,475 123,459 180,475 186,477 188,482 197,480 225,491 227,503 344,543 360,539 360,640 0,640',
          ]),
          rug: rug(portrait, [90, 55], '89.67,502.00 234.04,540.81 227.66,640.50 41.15,583.17', '#ba9e72'),
        },
      ],
    }),
  );
})();
