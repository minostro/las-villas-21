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

  function plane(points, cm, calibration, mask, holes = []) {
    return { cm, quad: points(calibration), mask: mask.map(points), holes: holes.map(points) };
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
          source: 'Vídeo IMG_2968, 1:31 · site/video-stills/primary-bedroom/lado-cama.jpg',
          overlays: { linen: { image: media + 'lino-principal-cabecero.webp', rect: [0, 0.5582417582, 0.65234375, 0.4417582418] } },
          floor: plane(portrait, [90, 120], '154,438 356,471 401,668 102,611', [
            '238,458 247,457 252,451 327,468 329,476 337,479 342,469 349,471 355,475 360,480 360,640 191,640 204,573 218,483 225,461 234,453',
          ]),
          rug: rug(portrait, [200, 250], '-224.1,431.3 257,514 230,2092 -1516,1384', '#c4b397'),
        },
        {
          name: 'Desde la terraza hacia el vestidor', image: archive + 'primary-bedroom/desde-ventana.jpg',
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
          source: 'Vídeo IMG_2967, 0:05 · site/video-stills/bedrooms/infantil-original.jpg',
          note: 'Al retirar la alfombra se reconstruye únicamente el pavimento que tapaba.',
          wall: plane(portrait, [130, 23], '110,271 250,271 250,293 111,293', ['110,271 250,271 250,293 111,293']),
          overlays: { linen: { image: media + 'lino-infantil-desde-entrada.webp', rect: [0, 0.5417582418, 0.564453125, 0.3142857143] } },
          floor: { ...childRoomFloor, holes: [childDeskRug] },
          off: { rug: { image: media + 'infantil-entrada-sin-alfombra.webp', floor: childRoomFloor } },
        },
        {
          name: 'Del escritorio hacia el pasillo', image: childWardrobe,
          source: 'Vídeo IMG_2967, 0:38 · vista hacia la puerta y el armario',
          note: 'Solo entra en el encuadre una esquina de la colcha. Al retirar la alfombra se reconstruye el suelo que tapaba.',
          overlays: { linen: { image: media + 'lino-infantil-desde-escritorio.webp', rect: [0.5078125, 0.8505494505, 0.4921875, 0.1494505495] } },
          floor: { ...childWardrobeFloor, holes: [childWardrobeRug] },
          off: { rug: { image: media + 'infantil-pasillo-sin-alfombra.webp', floor: childWardrobeFloor } },
        },
        {
          name: 'Cama y escritorio', image: 'site/photos/building-survey/page-32-image151.jpg',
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
          source: 'Vídeo IMG_2964, 0:04 · site/video-stills/bedrooms/invitados-original.jpg',
          wall: plane(portrait, [140, 35], '91,453 144,349 144,373 94,529', ['85,486 124,372 124,405 128,410 129,425 97,521 94,529']),
          floor: plane(portrait, [95, 100], '136,411 226,412 253,563 83,545', [
            '146,373 190,373 192,397 196,402 198,421 199,426 198,458 200,476 200,506 213,511 219,512 223,526 228,525 231,515 235,524 240,525 246,519 250,526 261,527 269,524 274,516 280,513 286,526 290,530 296,525 297,519 308,520 312,523 307,600 317,640 87,640 93,542 94,528 99,518 129,425 136,417 141,410',
          ]),
          rug: rug(portrait, [55, 140], '152.86,392.53 198.29,392.46 198.92,591.62 92.36,577.95', '#bfa986'),
        },
        {
          name: 'Desde la ventana hacia el espejo', image: media + 'invitados-desde-ventana.jpg',
          source: 'Vídeo IMG_2964, 0:21 · paso de los pies de cama',
          wall: plane(portrait, [150, 35], '0,448 224,377 224,433 0,532', ['0,448 222,377 220,425 224,432 0,532']),
          floor: plane(portrait, [65, 110], '233,444 320,405 376,486 218,566', [
            '0,532 224,433 232,432 236,429 241,429 303,400 306,393 338,379 360,389 360,482 347,481 340,480 325,477 317,481 302,489 292,494 279,507 261,513 246,524 231,530 208,546 191,554 155,578 123,592 103,608 83,619 67,630 58,640 0,640',
          ]),
          rug: rug(portrait, [140, 55], '59.90,536.36 288.26,432.42 300.91,475.06 -13.78,626.30', '#bfa986'),
        },
        {
          name: 'Vista general de las dos camas', image: 'site/photos/appraisal/page-27-im24.jpg',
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
          source: 'Vídeo IMG_2965, 0:01 · site/video-stills/bedrooms/flexible-original.jpg',
          overlays: { linen: { image: media + 'lino-flexible-umbral.webp', rect: [0.26171875, 0.4802197802, 0.54296875, 0.2637362637] } },
          floor: plane(portrait, [110, 110], '74,411 215,382 254,507 63,574', [
            '66,371 91,369 96,378 99,393 108,409 113,437 123,452 128,474 136,473 143,465 151,464 155,469 160,466 164,461 171,465 178,463 181,454 188,455 195,458 201,454 205,446 214,447 219,450 222,447 225,437 234,440 239,447 244,445 246,438 253,436 264,442 269,438 271,433 278,437 260,640 66,640 83,511 76,454',
          ]),
          rug: rug(portrait, [45, 120], '55.85,380.10 115.10,369.75 120.71,507.73 36.99,533.43', '#bdad95'),
        },
        {
          name: 'Desde el lateral de la cama', image: 'site/photos/building-survey/page-32-image152.jpg',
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
          source: 'Vídeo IMG_2968, 0:03 · encuentro de los dos frentes de armario',
          wall: plane(portrait, [43, 35], '77,358 137,385 138,446 81,417', ['77,358 137,385 138,446 81,417']),
          floor: plane(portrait, [110, 85], '151,442 238,382 376,425 288,504', [
            '82,418 139,447 232,378 319,403 313,429 309,435 313,436 317,430 322,407 354,421 355,431 359,432 360,431 360,640 102,640',
          ]),
          rug: rug(portrait, [55, 90], '146.52,454.38 193.68,421.36 345.61,480.93 297.40,526.20', '#ba9e72'),
        },
        {
          name: 'Desde el dormitorio hacia el baño', image: media + 'vestidor-hacia-bano.jpg',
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
