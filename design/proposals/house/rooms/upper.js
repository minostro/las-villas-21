(() => {
  const media = 'design/proposals/house/media/upper/';
  const survey = 'site/photos/building-survey/';
  const appraisal = 'site/photos/appraisal/';
  const still = 'site/video-stills/';

  // Las trazas se anotan en píxeles de la copia de trabajo, con el encuadre completo.
  // El cuadrilátero de escala puede prolongarse más allá de la superficie visible.
  function camera(width, height) {
    const points = text => text.trim().split(/\s+/).map(pair => {
      const [x, y] = pair.split(',').map(Number);
      return [x / width, y / height];
    });
    const plane = (outline, reference, cm, voids = []) => ({
      mask: (Array.isArray(outline) ? outline : [outline]).map(points),
      holes: voids.map(points), quad: points(reference), cm
    });
    return { points, plane };
  }
  const aseo1 = camera(375, 500);
  const aseo2 = camera(281, 500);
  const suite1 = camera(480, 269);
  const suite2 = camera(480, 360);
  const familiar1 = camera(480, 361);
  const familiar2 = camera(281, 500);
  const hall = camera(281, 500);
  const attic1 = camera(446, 500);
  const attic2 = camera(480, 269);
  const attic3 = camera(480, 444);
  const stairs1 = camera(374, 500);
  const stairs2 = camera(281, 500);

  const wet = { toggleWall: true, wallLabel: 'Pared', wallToggleLabel: 'Mostrar el revestimiento de pared',
    defaultShape: 'cuadrado', defaultColor: '1A', defaultWallShape: 'ta006', defaultWallColor: '2B' };
  const honey = { defaultShape: 'hexagono', defaultColor: '1A' };

  const skirting = { toggleWall: true, wallDefault: false, defaultWallShape: 'ta006', defaultWallColor: 'T2' };
  const aseo = {
    ...wet, id: 'aseo', name: 'Aseo de cortesía', level: 'Planta baja', pages: [10],
    brief: 'Un suelo arena y una pared clara recogen la propuesta del aseo de la página 10. El espejo, la encimera y los sanitarios conservan su sitio en los dos encuadres.',
    scale: 'El plano sitúa el aseo entre el salón y la cocina. El recinto mide aproximadamente 1,4 × 1,2 m por proporción del dibujo. Medir ambas paredes y la distancia del inodoro al mueble.',
    views: [
      { name: 'Desde el pasillo', image: media + 'aseo-puerta.jpg', source: 'Inspección de la vivienda, foto site/photos/building-survey/page-37-image175.jpg. Vista desde fuera del aseo, girada a su orientación vertical.',
        floor: aseo1.plane('140,471 167,444 201,410 224,385 229,370 243,376 257,376 266,364 270,350 293,345 305,354 281,500 140,500',
          '130,277 310,352 291,500 -14,359', [125, 85]),
        walls: [
          // The mirror and its bevel remain intact. This is the exposed tile below it.
          aseo1.plane('133,246 177,231 183,228 185,223 194,218 193,240 188,244 187,248 182,250 181,257 169,260 163,260 159,257 154,258 152,264 135,273',
            '134,246 194,218 193,240 135,273', [51, 19]),
          aseo1.plane('247,19 368,0 306,354 293,346 298,328 294,316 282,307 256,298 241,295 240,272 245,266 238,261 242,251 226,245',
            '247,19 368,0 342,174 238,178', [79, 112], ['270,34 278,34 278,43 269,44', '285,36 299,35 299,53 285,53', '305,33 322,32 320,52 305,52']),
          aseo1.plane('198,0 223,1 247,19 237,226 230,245 201,255 194,257 192,244 187,243 188,231 195,226',
            '198,0 247,19 237,226 195,242', [38, 153])
        ] },
      { name: 'Junto al lavabo', image: media + 'aseo-lavabo.jpg', source: 'Vídeo IMG_2963.mp4 · 0:10,05. Cámara dentro de la puerta, junto al borde de la encimera.',
        floor: aseo2.plane('142,500 196,403 209,389 223,390 238,393 254,385 264,373 270,359 281,355 281,500',
          '169,345 284,393 280,529 111,445', [67, 55]),
        walls: [
          aseo2.plane('0,280 102,244 120,237 132,230 137,225 140,239 135,241 136,247 130,247 128,251 127,258 125,262 108,272 100,277 96,275 90,277 87,281 86,286 72,294 0,334',
            '0,280 137,225 135,259 0,334', [67, 19]),
          aseo2.plane('198,0 281,0 281,323 263,312 233,302 215,299 211,289 217,280 204,276 206,247 196,244',
            '198,32 281,7 281,232 196,220', [59, 137]),
          aseo2.plane('132,0 198,0 196,243 181,242 159,254 146,257 143,248 140,242 138,242 141,229',
            '132,0 198,28 196,219 141,233', [47, 127])
        ] }
    ]
  };
  const suite = {
    ...wet, id: 'bano-suite', name: 'Baño de la suite', level: 'Primera planta', pages: [8],
    brief: 'La página 8 combina madera clara y cerámica cálida alrededor del lavabo. Aquí se puede comparar la cerámica con el mueble existente y decidir si se conserva la alfombrilla junto a la bañera.',
    scale: 'El baño ocupa la crujía del dormitorio principal, acotada en 3,15 × 2,60 m. Comprobar el hueco útil entre bañera, inodoro y lavabo y la altura del revestimiento.',
    toggles: [{ id: 'alfombrilla', name: 'Alfombrilla junto a la bañera', default: true }],
    views: [
      { name: 'Desde el vestidor', image: appraisal + 'page-25-im20.jpg', source: 'Tasación, foto site/photos/appraisal/page-25-im20.jpg. Desde el vestidor se ven el lavabo, el radiador y el lateral de la bañera.',
        floor: suite1.plane('95,269 143,212 149,211 150,217 157,225 166,229 177,227 184,222 189,212 196,212 196,219 294,225 302,265 303,269',
          '141,211 297,225 311,269 92,256', [217, 67], ['250,269 250,257 254,250 262,245 271,242 283,242 292,244 297,248 300,255 303,269']),
        off: { alfombrilla: { image: media + 'suite-entrada-sin-alfombrilla.webp', floor: suite1.plane('95,269 143,212 149,211 150,217 157,225 166,229 177,227 184,222 189,212 196,212 196,219 294,225 302,265 303,269',
          '141,211 297,225 311,269 92,256', [217, 67]) } },
        walls: [
          // Narrow tiled return between the vanity and the glazed bath screen.
          suite1.plane('300,31 312,13 309,61 306,142 304,212 294,225',
            '300,31 312,13 304,212 294,225', [24, 240]),
          // Back of the shower alcove, between the glazed screen and the door jamb.
          suite1.plane('314,32 372,32 356,174 352,175 351,170 349,169 346,171 345,176 321,176 321,168 316,163 312,162 315,65 325,65 327,62 324,58 319,59 315,62 312,61',
            '314,32 372,32 356,177 310,175', [75, 181]),
          suite1.plane('0,0 72,0 141,31 145,213 95,264 92,258 88,209 86,204 78,202 68,207 43,222 37,228 42,269 0,269',
            '0,0 141,31 145,213 0,326', [218, 243], ['109,169 115,164 128,163 135,169 133,179 125,181 121,198 116,196 113,180 109,177']),
          suite1.plane('141,32 299,32 295,139 279,139 279,63 201,63 199,144 195,145 191,153 164,153 159,158 158,180 152,188 148,199 149,213 145,213',
            '141,32 299,32 294,224 145,213', [214, 240])
        ] },
      { name: 'Desde el lavabo hacia la bañera', image: survey + 'page-36-image170.jpg', source: 'Inspección, foto site/photos/building-survey/page-36-image170.jpg. Vista transversal de la bañera y de la puerta del vestidor.',
        floor: suite2.plane('142,360 147,337 184,325 328,290 335,291 336,300 402,293 480,349 480,360',
          '184,325 329,290 415,347 209,402', [126, 67], ['181,360 182,349 187,337 198,328 212,323 230,317 250,312 268,311 281,313 289,319 296,328 300,343 301,360']),
        off: { alfombrilla: { image: media + 'suite-banera-sin-alfombrilla.webp', floor: suite2.plane('142,360 147,337 184,325 328,290 335,291 336,300 402,293 480,349 480,360',
          '184,325 329,290 415,347 209,402', [126, 67]) } },
        walls: [
          // Tiled bath apron below the acrylic rim, clipped at the jamb and its doorstop.
          suite2.plane('181,278 202,274 206,272 302,252 303,305 184,325',
            '181,278 302,252 303,305 184,325', [124, 54]),
          suite2.plane('302,252 340,243 335,287 332,287 328,288 325,291 325,294 304,300',
            '302,252 340,243 335,291 304,300', [40, 54]),
          suite2.plane('147,45 342,56 361,51 342,209 337,210 328,215 321,214 307,214 307,197 301,197 300,213 291,214 291,198 286,199 286,215 278,216 277,199 272,199 272,216 265,216 266,201 260,202 260,216 249,219 243,222 232,223 207,229 193,74 185,72 154,73',
            '147,45 342,56 337,211 203,228', [171, 146], ['255,116 309,114 315,168 311,180 305,178 278,181 263,197 254,195 249,186 250,165']),
          suite2.plane('0,0 143,0 181,273 183,323 146,337 131,245 130,237 84,243 82,232 77,229 73,231 73,241 63,241 58,230 52,229 48,233 46,239 40,229 24,83 17,54 4,41 0,40',
            '0,0 143,0 181,273 51,256', [88, 178])
        ] }
    ]
  };
  const familiar = {
    ...wet, id: 'bano-familiar', name: 'Baño familiar', level: 'Primera planta', pages: [10],
    brief: 'La reforma de la página 10 plantea una ducha y conserva el eje de los sanitarios. Las vistas permiten probar la combinación de pared y suelo en el baño actual antes de definir la obra.',
    scale: 'La planta acota 3,35 m en el tramo del baño familiar. El hueco interior tiene aproximadamente 1,6 m de ancho por lectura del dibujo. Verificar el fondo útil y la posición del desagüe.',
    views: [
      { name: 'Lavabo y mampara', image: survey + 'page-36-image171.jpg', source: 'Inspección, foto site/photos/building-survey/page-36-image171.jpg. Vista desde los sanitarios hacia el lavabo y la mampara.',
        floor: familiar1.plane('87,361 87,325 77,319 151,291 169,280 179,276 195,312 328,238 346,251 359,263 369,262 480,349 480,361',
          '64,331 328,236 467,345 136,475', [166, 87]),
        walls: [
          familiar1.plane('0,0 83,0 137,128 128,144 33,164 30,153 19,153 14,168 0,170',
            '0,0 83,0 137,128 0,156', [79, 89], ['0,106 22,103 37,131 9,136 0,123']),
          familiar1.plane('336,0 480,0 480,64 374,246 364,258 353,252 333,238 365,142 370,128 316,119',
            '336,0 480,0 372,249 312,116', [103, 140]),
          familiar1.plane('0,187 17,181 19,179 23,193 50,217 86,239 135,257 155,248 158,253 178,272 148,288 74,309 62,310 61,285 57,271 4,217 0,216',
            '0,156 144,127 178,270 67,310', [90, 72])
        ] },
      { name: 'Hacia el bidé y el radiador', image: media + 'familiar-bide.jpg', source: 'Vídeo IMG_2968.mp4 · 3:45,20. Segundo baño al salir del vestidor y cruzar el pasillo. El bidé y el radiador identifican la vista hacia la pared opuesta.',
        floor: familiar2.plane('59,500 82,370 89,337 101,332 99,356 99,365 147,365 158,358 162,338 173,333 186,322 192,308 191,295 246,295 248,312 241,317 240,331 244,343 256,353 272,359 281,360 281,500',
          '89,294 281,294 307,500 56,500', [156, 108]),
        walls: [
          familiar2.plane('69,0 281,0 281,277 258,277 252,279 247,284 245,294 190,294 187,287 182,282 174,279 166,277 124,277 109,278 98,281 91,289 87,294',
            '69,0 281,0 281,294 87,294', [159, 221], [
              '92,278 98,269 104,264 112,258 118,258 125,274 125,278',
              '116,225 127,222 128,215 131,215 133,220 132,225 140,224 142,225 140,230 134,234 131,235 132,254 134,261 131,264 129,253 129,237 124,238 118,235 116,232 121,234 130,233 135,231 138,227 121,227 120,230',
              '169,220 172,217 179,218 183,215 235,216 238,214 239,209 246,207 251,207 253,211 259,213 262,216 261,222 255,224 248,225 244,231 237,232 236,226 230,226 219,285 216,289 180,290 177,292 170,290 170,285 173,281 177,246 173,272 171,278 166,280 163,279 163,273 167,249 170,228'
            ]),
          familiar2.plane('0,0 68,0 87,279 81,294 77,364 59,500 0,500',
            '0,0 68,0 87,294 0,438', [105, 221], [
              '69,381 74,379 79,384 78,390 74,393 68,394',
              '62,416 67,413 72,415 75,419 73,423 67,424 61,425',
              '80,327 86,325 92,327 91,333 84,337 80,335'
            ])
        ] }
    ]
  };
  const landing = {
    ...honey, ...skirting, wallLabel: 'Zócalo bajo los cuadros', wallToggleLabel: 'Probar el zócalo cerámico de 35 cm', id: 'pasillo', name: 'Pasillo de los dormitorios', level: 'Primera planta', pages: [57],
    brief: 'El panal arena enlaza los umbrales de los dormitorios. Una alfombra de pasillo de 65 × 180 cm permite comparar cuánto dibujo queda visible a cada lado.',
    scale: 'El plano reserva unos 1,0 m de paso en el tramo estrecho y acota 4,25 m junto a la escalera. Confirmar el ancho libre entre rodapiés antes de elegir la alfombra.',
    toggles: [{ id: 'rug', name: 'Alfombra de pasillo · 65 × 180 cm', default: false }],
    views: [
      { name: 'Desde el rellano', image: media + 'rellano-pasillo.jpg', source: 'Vídeo IMG_2966.mp4 · 0:11,58. Desde el rellano, mirando hacia los dormitorios del fondo.',
        wall: hall.plane('162,248 281,486 281,500 244,500 162,257 162,255 166,264 176,268 175,251 164,247',
          '162,249 208,338 244,500 162,257', [285, 35]),
        floor: hall.plane('0,397 65,397 96,287 96,264 104,263 115,245 118,244 120,249 128,250 136,248 136,244 143,243 150,248 161,251 162,257 244,500 0,500',
          '100,281 169,280 211,397 65,397', [102, 210]),
        rug: { quad: hall.points('107,281 151,281 168,368 87,368'), cm: [65, 180], color: '#b7a283' } },
      { name: 'Desde el dormitorio infantil', image: media + 'pasillo-rellano.jpg', source: 'Vídeo IMG_2967.mp4 · 0:45,85. Desde la puerta del dormitorio infantil hacia la consola del rellano.',
        wall: hall.plane('88,332 118,261 122,254 123,256 119,270 89,364',
          '88,332 123,251 119,270 89,364', [240, 35]),
        floor: hall.plane('60,500 61,371 83,369 89,364 119,270 126,254 130,259 135,257 137,250 143,247 158,246 158,249 165,253 169,254 170,290 176,315 179,323 187,323 187,351 209,430 207,500',
          '115,281 168,281 205,406 65,406', [102, 265]),
        rug: { quad: hall.points('119,282 154,282 160,340 100,340'), cm: [65, 180], color: '#b7a283' } }
    ]
  };

  // Cada huella y cada tabica tienen su propio plano. El canto de madera queda
  // en la imagen original entre ambos polígonos, también al cambiar de formato.
  const frontTreads = [
    ['93,404 235,416 237,423 245,434 257,441 257,443 110,428 111,421 103,420 94,420 90,418 82,417', '93,404 237,416 258,444 75,426'],
    ['110,354 240,367 238,380 236,383 97,369', '110,354 240,367 237,384 96,370'],
    ['122,314 243,325 242,337 112,326', '122,314 243,325 242,339 111,327'],
    ['135,279 244,290 244,298 124,288', '135,279 244,290 244,300 124,289'],
    ['143,250 244,259 244,265 135,258', '143,250 244,259 244,267 134,259'],
    ['151,226 245,235 245,240 144,231', '151,226 245,235 245,241 143,232'],
    ['157,206 245,212 245,216 151,211', '157,206 245,212 245,218 151,212'],
    ['163,188 244,193 244,197 158,193', '163,188 244,193 244,199 158,194'],
    ['168,172 243,177 243,179 164,177', '168,172 243,177 243,181 164,178'],
    ['173,157 244,162 244,164 169,161', '173,157 244,162 244,165 169,162'],
    ['177,144 244,148 244,150 174,148', '177,144 244,148 244,151 174,149'],
    ['181,133 244,135 244,138 178,136', '181,133 244,135 244,139 178,137'],
    ['184,126 243,122 244,126 182,129', '184,126 243,122 244,127 182,130']
  ];
  const frontRisers = [
    '112,446 258,460 288,466 293,465 292,486 113,465',
    '96,383 237,397 235,415 93,401', '110,340 241,351 240,365 111,353',
    '125,302 244,313 243,323 124,314', '135,270 244,277 244,289 135,279',
    '144,243 245,251 244,258 144,251', '152,220 244,225 244,233 151,226',
    '158,200 244,205 244,212 157,206', '164,182 243,185 244,192 163,187',
    '169,167 243,170 244,175 168,172', '174,153 243,156 243,161 173,157',
    '179,140 244,143 244,147 178,144', '181,130 244,129 244,134 181,133'
  ];
  const stairs = {
    ...honey, id: 'escalera', name: 'Escalera interior', level: 'Entre plantas', pages: [9, 64],
    defaultWallShape: 'hexagono', defaultWallColor: '1A', toggleWall: true,
    wallLabel: 'Tabicas', wallToggleLabel: 'Revestir las tabicas',
    brief: 'El dossier prolonga el panal arena desde el pasillo hasta las huellas y tabicas. Conserva el canto de madera y prueba el frente de los peldaños por separado.',
    scale: 'El ancho del tramo se estima en 90 cm a partir de la caja de escalera del plano. Se han usado 28 cm de huella y 17 cm de tabica como hipótesis. Medir un peldaño y presentar una pieza a tamaño real antes de cortar.',
    views: [
      { name: 'Tramo desde el vestíbulo', image: media + 'escalera-tramo.jpg', source: 'Inspección, foto site/photos/building-survey/page-34-image162.jpg, girada a vertical. Primer tramo desde el vestíbulo con canto y pasamanos de madera.',
        floors: frontTreads.map(([outline, ref]) => stairs1.plane(outline, ref, [90, 28])),
        walls: frontRisers.map((outline, index) => stairs1.plane(outline, index === 0 ? '78,442 292,466 292,486 78,462' : outline, [90, 17])) },
      { name: 'Arranque desde el rellano', image: still + 'stairs/rellano.jpg', source: 'Fotograma original site/video-stills/stairs/rellano.jpg. En el rellano de la primera planta, junto a la consola, mirando el arranque del tramo superior.',
        floors: [
          stairs2.plane('114,500 116,449 117,431 124,430 125,417 120,348 120,318 113,278 114,263 146,260 154,261 156,288 166,291 226,372 281,360 281,500',
            '101,282 169,271 279,464 99,498', [103, 163]),
          stairs2.plane('169,275 185,270 260,333 264,342 228,349', '185,270 264,342 228,349 169,275', [90, 28]),
          stairs2.plane('190,254 218,247 281,287 281,317 267,320', '218,247 300,298 267,320 190,254', [90, 28]),
          stairs2.plane('226,242 263,233 281,246 281,278', '263,233 344,274 305,293 226,242', [90, 28]) ],
        walls: [
          stairs2.plane('228,359 266,349 281,344 281,359 227,372', '228,359 281,344 281,359 227,372', [28, 17]),
          stairs2.plane('266,326 281,321 281,340 267,344', '266,326 281,321 281,340 267,344', [17, 17]),
          stairs2.plane('170,284 224,357 226,368 169,293', '170,284 224,357 226,368 169,293', [90, 17]),
          stairs2.plane('190,261 264,325 265,340 189,271', '190,261 264,325 265,340 189,271', [90, 17]),
          stairs2.plane('223,251 281,284 281,301 223,263', '223,251 303,297 303,315 223,263', [90, 17]) ] }
    ]
  };

  const attic = {
    ...honey, ...skirting, wallLabel: 'Rodapié de los pilares', wallToggleLabel: 'Probar el rodapié cerámico', id: 'buhardilla', name: 'Buhardilla', level: 'Buhardilla', pages: [11, 62, 63],
    brief: 'El mismo panal arena recorre el estar y llega al escritorio bajo la cubierta. La alfombra opcional de 70 × 150 cm ocupa el paso junto al sofá, visible desde la escalera y la terraza.',
    scale: 'La planta marca un ancho de 6,05 m. La cadena izquierda suma 3,15 m de terraza y 12,25 m de interior. En el otro lateral figura un total de 14,40 m. Comprobar esta discrepancia en la casa. La proyección usa la retícula existente, estimada en 40 cm. Medir una losa, el paso junto al sofá y la altura bajo la pendiente.',
    toggles: [{ id: 'rug', name: 'Alfombra junto al sofá · 70 × 150 cm', default: false }],
    views: [
      { name: 'Desde la escalera a la terraza', image: still + 'attic/estar-origen.jpg', source: 'Fotograma original site/video-stills/attic/estar-origen.jpg. Misma vista de la casa que en la página 62 del dossier.',
        walls: [
          attic1.plane('115,442 129,440 129,451 115,455', '115,442 129,440 129,451 115,455', [15, 10]),
          attic1.plane('129,440 141,435 142,448 129,451', '129,440 141,435 142,448 129,451', [15, 10]),
          attic1.plane('141,435 147,430 149,440 142,448', '141,435 147,430 149,440 142,448', [11, 10]) ],
        floor: attic1.plane('69,500 85,484 105,467 111,455 125,455 140,449 149,440 146,408 156,403 178,398 182,385 178,374 178,363 192,358 195,343 193,328 196,319 200,316 201,293 278,294 278,326 281,327 283,295 291,295 290,350 294,350 296,301 311,304 311,351 315,354 317,327 324,355 329,363 356,366 355,385 358,390 363,368 399,369 398,397 401,399 406,372 418,344 421,335 436,339 432,380 436,383 439,392 443,390 446,379 446,466 427,466 412,468 401,466 379,442 373,435 369,435 369,445 358,500',
          '169,421 238,421 237,458 154,458', [40, 40]),
        rug: { quad: attic1.points('218,303 261,303 266,322 211,322'), cm: [70, 150], color: '#b39b7d' } },
      { name: 'Desde la terraza al estar', image: appraisal + 'page-28-im27.jpg', source: 'Tasación, foto site/photos/appraisal/page-28-im27.jpg. Desde la terraza, con la barandilla a la derecha y el espacio bajo cubierta al fondo.',
        floor: attic2.plane('22,269 14,223 88,195 138,178 137,204 139,215 158,215 187,222 196,222 216,211 218,202 216,174 220,174 222,196 230,194 231,178 233,179 234,217 237,217 236,192 260,183 265,179 265,155 269,150 268,145 295,145 298,151 315,152 315,147 331,146 331,153 326,163 324,186 322,215 326,215 327,197 335,197 334,202 338,202 340,196 365,199 365,224 370,226 373,197 379,200 386,216 394,218 398,231 402,236 408,236 410,223 417,224 409,248 405,256 408,258 418,235 426,228 430,226 421,262 414,269',
          '273,222 312,232 298,255 255,241', [40, 40]),
        rug: { quad: attic2.points('268,189 319,197 268,267 201,241'), cm: [70, 150], color: '#b39b7d' } },
      { name: 'Rincón de trabajo', image: still + 'attic/trabajo-origen.jpg', source: 'Fotograma original site/video-stills/attic/trabajo-origen.jpg. Rincón del escritorio bajo la pendiente, documentado en la página 63.', note: 'La alfombra opcional queda fuera de este encuadre, en la zona de estar.',
        wall: attic3.plane('404,368 437,370 438,375 435,377 435,380 402,377',
          '404,368 441,370 440,380 402,377', [31, 10]),
        floor: attic3.plane('202,444 213,388 232,324 236,302 242,297 248,294 246,282 250,278 255,280 258,278 266,279 271,283 277,283 279,279 273,272 252,270 251,251 261,248 271,233 275,220 304,219 344,221 366,224 375,226 368,242 354,244 348,255 342,265 336,283 337,302 344,318 349,326 357,329 385,328 402,368 404,377 438,381 444,397 466,441 467,444',
          '279,339 362,347 377,404 274,392', [40, 40]) }
    ]
  };
  window.houseRooms.push(aseo, suite, familiar, landing, stairs, attic);
})();
