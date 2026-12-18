"use strict";

// Points follow the 1350 × 983 reference used by the camera catalogue.
// sx/sy convert paper coordinates to centimetres using the printed bay spans.
// Interior faces, furniture centres and unmeasured footprints are estimates.
(() => {
  const box = (l,t,r,b) => [[l,t],[r,t],[r,b],[l,b]];
  const item = (kind,x,y,w,d,label,options={}) => ({kind,x,y,w,d,label,...options});
  const rug = (x,y,w,d,label,color) => item("rug",x,y,w,d,label,{when:"rug",color});
  const bed = (x,y,w,d,rotation,label) => item("bed",x,y,w,d,label,{rotation});
  const deskHeight = 74;
  const desk = (x,y,w,d,label="Escritorio") => item("desk",x,y,w,d,label,{h:deskHeight});
  const fitted = (x,y,w,d,label="Armario") => item("cabinet",x,y,w,d,label);
  const door = (hx,hy,cx,cy,ox,oy) => [[hx,hy],[cx,cy],[ox,oy]];
  const first = {sx:605/209, sy:445/149};
  const hallScale = {sx:265/100, sy:530/178};
  // Rotate a leaf in centimetres, then return to the two paper scales.
  function hallLeaf(hx,hy,cx,cy,turn) {
    const dx=(cx-hx)*hallScale.sx,dy=(cy-hy)*hallScale.sy;
    return door(hx,hy,cx,cy,hx-turn*dy/hallScale.sx,hy+turn*dx/hallScale.sy);
  }
  const towardGarden = [[685,218],[739,218]];
  const rooms = {
    "terraza-entrada": {
      schematic:true,sx:605/221,sy:310/93,crop:[134,570,465,781],
      // Same two surveyed facade faces used in the ground floor 3D model.
      // The gate and lateral boundaries extend beyond the printed sheet.
      outline:[[198,705],[299,705],[299,612],[417,612],[417,873],[198,873]],
      wall:[[[199,712],[199,867]]],
      doors:[door(234,705,263,705,234,681),door(309,612,335,612,309,591)],
      windows:[[[347,612],[397,612]]],gaps:[[[232,873],[267,873]]],
      things:[
        item("utility-sink",406,636,154,59,"Fregadero exterior junto a la ventana de cocina",{rotation:90}),
        item("planter",408,771,44,494,"Jardinera lateral"),
        item("hoop",225,724,85,84,"Canasta portátil",{when:"canasta"})
      ],
      edges:[[251,686,"Vestíbulo"],[357,602,"Cocina"],[254,864,"Cancela"]],
      title:"Disposición del patio · sin escala",
      original:"Final de la planta baja",
      note:"La cota de 3,10 m abarca el tramo entre el frente del vestíbulo y la fachada retranqueada de la cocina. El plano dibuja una puerta exterior en cada frente y la ventana junto a la puerta de la cocina. La tasación (pág. 33, imagen 40) muestra ambos accesos y la canasta. La visita del 10/12/2026 (13:04:11 y 13:04:15) sitúa el fregadero sobre la medianera, entre la fachada de cocina y la jardinera. Medir el largo de la encimera y su fondo. La inspección (pág. 12, imagen 67) muestra la cancela y la jardinera. La planta y el modelo 3D comparten una estimación fotogramétrica de unos 5,6 m entre el frente del vestíbulo y la cancela. Hay que medir ese fondo, la luz de la cancela y la jardinera."
    },
    porche:{
      crop:[162,76,448,227], original:"Porche en la planta baja", title:"Planta amueblada del modelo",
      note:"El plano acota 6,05 m entre los extremos de la fachada. El fondo cubierto se estima en 3,00 m. La mesa de 1,70 × 0,85 m y las sillas se contrastan con IMG_2962 (00:57 y 01:36) y la inspección (pág. 23). Confirmar la mesa, los respaldos y la distancia al raíl."
    },
    vestibulo:{
      ...hallScale,crop:[145,397,355,750],
      outline:[[241,435],[292,435],[292,695],[207,695],[207,612],[241,612]],
      context:[{shape:box(207,479,240,610),label:"Escalera"}],
      doors:[hallLeaf(234,695,263,695,-1),hallLeaf(292,487,292,510,-1),hallLeaf(292,473,292,449,1),
        hallLeaf(243,435,266,435,-1),hallLeaf(289,435,266,435,1),hallLeaf(241,482,241,507,-1)],
      wall:[[[290,515],[290,600]]],things:[rug(266,540,70,180,"Pasillera · 70 × 180 cm","#c3af93"),
        item("table",285,668,32,93,"Consola del vestíbulo"),
        fitted(244,456,7,90,"Frente del armario del distribuidor")],
      edges:[[266,449,"Salón"],[247,655,"Entrada"]],
      note:"La cota de 3,10 m abarca el tramo del vestíbulo y la de 5,30 m alcanza el salón. El plano sitúa la bisagra de la puerta de la cocina en la jamba próxima al aseo. Las dos hojas acristaladas abren hacia el salón y se ven juntas en IMG_2963 (00:01). La tasación (pág. 30, imagen 34) muestra la consola a la derecha al entrar. IMG_2963 (00:30–00:35) sitúa el armario frente al aseo. El paso junto a la escalera mide unos 1,35 m por proporción del dibujo. Medir el paso entre rodapiés y la luz de las puertas."
    },
    escalera:{
      sx:90/33,sy:425/140, crop:[151,433,344,639],outline:[[207,478],[240,478],[240,611],[207,611]],
      steps:true,gaps:[[[208,611],[239,611]]],things:[],
      note:"El plano dibuja la caja y los giros. El ancho útil se estima en 90 cm. Las huellas de 28 cm y las tabicas de 17 cm son hipótesis para el revestimiento. Contrastar el canto de madera con IMG_2963 (01:10) e IMG_2966 (00:05) y medir un peldaño completo."
    },
    aseo:{
      sx:2.9,sy:3, crop:[232,415,395,512], outline:box(294,437,342,475),
      doors:[door(294,475,294,450,318,475)],
      things:[item("basin",310,444,55,38,"Lavabo"),item("wc",332,451,37,61,"Inodoro"),
        item("radiator",322,473,53,10,"Radiador en el tabique de la cocina")],
      wall:[[[296,438],[340,438]],[[340,438],[340,473]]],
      note:"El aseo está entre cocina, salón y pasillo. El interior de unos 1,4 × 1,2 m se obtiene por proporción. El lavabo y el inodoro se leen juntos desde la puerta en IMG_2963 (00:10). La separación y las distancias a los tabiques son aproximadas. Al girar desde el lavabo a 00:15–00:16 se ve el radiador en el tabique de la cocina, a mano derecha desde el umbral. Su ancho y vuelo son aproximados."
    },
    principal:{
      panorama:{
        source:"IMG_2968",video:2968,start:82,end:209,
        observed:"El recorrido muestra la corredera, el cabecero y las mesillas a 01:26–01:46. Al volver de la terraza, entre 03:04 y 03:26, aparecen el radiador bajo la repisa, el televisor, el ventilador y el paso al vestidor.",
        missing:"Para fijar la cámara y el paso, medir el largo del colchón, la distancia de sus pies al frente de la cómoda y la altura del techo. Una toma lateral con la cinta entre esos dos muebles permitirá comprobar la profundidad que el vídeo muestra en perspectiva."
      },
      ...first, crop:[636,175,822,386],outline:[[656,219],[761,219],[761,333],[692,333],[692,344],[656,344]],
      gaps:[[[656,344],[692,344]]],windows:[towardGarden],
      context:[{shape:box(694,334,760,356),label:"Armario"}],wall:[[[657,299],[657,344]]],
      things:[
        rug(713,287,250,200,"Alfombra de lana · 200 × 250 cm","#bea98c"),
        bed(726,284,150,190,90,"Cama doble"),
        item("table",751,250,45,46,"Mesilla"),item("table",751,319,45,46,"Mesilla"),
        fitted(663,237,36,82,"Cómoda con televisor"),item("radiator",658,275,11,75,"Radiador a los pies de cama"),
        item("shelf",659.2,275,19,108,"Repisa sobre el radiador")
      ],
      note:"La cota transversal de 3,15 m corresponde a la crujía. La de 4,45 m alcanza el fondo del armario, incluido en el tramo. IMG_2968 (01:24, 01:31 y 03:05) sitúa la cama en el lado opuesto a la cómoda y deja libre el paso al vestidor. La cama se representa con una huella estimada de 150 × 190 cm. Medir la distancia entre sus pies y la cómoda."
    },
    infantil:{
      panorama:{
        source:"IMG_2967",video:2967,start:3,end:44,
        observed:"Entre 00:03 y 00:20 se ven el cabecero, la ventana sobre el escritorio y el radiador. El regreso a 00:32–00:42 muestra el frente del armario y la puerta. La inspección, pág. 32, imagen 151, recoge la cama y el escritorio juntos.",
        missing:"Faltan el fondo del escritorio, la altura del tablero y el paso entre cama y armario. Una toma perpendicular del extremo de la cama con la alfombra levantada y la cinta en el suelo permitiría situar el borde que queda tapado y escalar la alternativa sin alfombra."
      },
      ...first,sy:425/145,crop:[504,177,684,381],outline:box(563,219,653,330),
      context:[{shape:box(563,333,618,355),label:"Armario"}],
      doors:[door(648,330,622,330,648,305)],windows:[[[584,219],[636,219]]],
      wall:[[[584,221],[636,221]]],
      things:[
        rug(594,310,118,75,"Alfombra amarilla · huella estimada","#c9a13d"),
        bed(596,277,90,190,-90,"Cama individual"),
        item("table",571,251,43,44,"Mesilla junto al escritorio"),
        // Inspection p. 32, image 151. A continuous desktop supports both shelf towers.
        desk(608,228,248,48),
        item("cabinet",574,226,50,32,"Estantería sobre el escritorio",{baseHeight:deskHeight}),
        item("cabinet",643,226,45,32,"Estantería sobre el escritorio",{baseHeight:deskHeight}),
        fitted(590.5,328,154,10,"Frente del armario empotrado"),
        item("radiator",651,260,11,72,"Radiador en el lateral a los pies de la cama"),
        item("shelf",649.5,260,20,115,"Repisa sobre el radiador")
      ],
      note:"Los 2,90 × 4,25 m del dormitorio 1 incluyen la franja del armario al fondo. La inspección (pág. 32, imagen 151) y los dos sentidos de IMG_2967 (00:05 y 00:38) sitúan el escritorio bajo la ventana y el cabecero en la pared lateral. A 00:17 se distinguen la repisa, el radiador y el equipo mural de aire en el lateral derecho al mirar hacia el escritorio. El armario empotrado abre hacia el dormitorio, junto a la puerta. Cama de 90 × 190 cm y alfombra amarilla estimadas. El tablero continuo bajo las dos estanterías se estima en 248 × 48 cm a partir de la foto de las 13:46:42. Medir cama, alfombra y fondo del escritorio."
    },
    invitados:{
      ...first,sy:340/101,crop:[507,585,680,747],outline:box(563,611,653,703),
      wall:[[[651,630],[651,688]]],
      doors:[door(647,611,622,611,647,635)],windows:[[[580,703],[635,703]]],
      things:[
        rug(643,659,55,140,"Pasillera · 55 × 140 cm","#bca77e"),
        bed(596,650,80,190,-90,"Cama junto al armario"),bed(596,680,80,190,-90,"Cama junto a la ventana"),
        fitted(590,619,147,44,"Armario"),
        item("radiator",653-6/first.sx,670,12,85,"Radiador"),
        item("shelf",653-9/first.sx,670,18,120,"Repisa sobre el radiador")
      ],
      note:"La banda de 2,90 m y el tramo de 3,40 m incluyen los cerramientos. La tasación (pág. 27, imagen 24) y el recorrido IMG_2964 (00:04 y 00:21) sitúan las dos camas frente al radiador y su repisa. Con camas estimadas de 80 × 190 cm quedan unos 70 cm hasta la pared a ras de suelo. Se estiman vuelos de 12 cm para el radiador y 18 cm para la repisa, que dejarían unos 52 cm de paso a esa altura. La pasillera de 55 cm cabe en el suelo y entra bajo la repisa. Medir ambos vuelos, el paso a los pies de cama y el giro de la puerta."
    },
    flexible:{
      panorama:{
        source:"IMG_2965",video:2965,start:0,end:41,
        observed:"La entrada muestra la cama, la ventana y el ventilador. A 00:14–00:21 se enlazan escritorio, radiador y puerta hacia la escalera. A 00:24–00:38 se ve abrir y cerrar el armario junto a la cama.",
        missing:"Para reproducir el frente de trabajo en 360°, medir el fondo del escritorio, la altura hasta el alféizar y el paso entre el lateral de la cama y el armario. Una foto desde el pie de cama con la cinta sobre ese paso permitiría comprobar la pasillera de 45 cm con las hojas abiertas."
      },
      ...first,sy:345/114,crop:[634,474,824,641],outline:box(656,506,761,609),
      doors:[door(656,510,656,533,677,510)],windows:[[[684,609],[741,609]]],
      wall:[[[684,607],[741,607]]],
      things:[rug(714,533,120,45,"Pasillera · 45 × 120 cm","#bfad93"),
        bed(727,556,90,190,90,"Cama individual"),desk(709,600,218,49),
        fitted(706,516,154,53,"Armario"),
        item("table",752,533,43,43,"Mesilla junto al armario"),item("table",752,579,43,43,"Mesilla del lado del escritorio"),
        item("radiator",658,563,11,70,"Radiador junto a la puerta"),
        item("shelf",659.5,563,20,118,"Repisa entre la puerta y el escritorio")],
      note:"El dormitorio 2 ocupa una crujía acotada en 3,15 × 3,45 m. El escritorio sigue bajo la ventana en IMG_2965 (00:14). Entre 00:17 y 00:20 se ve el radiador bajo la repisa del tabique que da a la escalera. La inspección (pág. 17, imagen 86) muestra las dos mesillas que flanquean el cabecero. El umbral (00:01) y la vuelta hacia el armario (00:38) sitúan el paso entre el lateral de la cama y el armario. Se estima la cama en 90 × 190 cm. Medir el paso con las hojas abiertas."
    },
    vestidor:{
      wallNote:"En IMG_2968 (00:03), la franja de 35 cm recorre el costado enlucido que separa el primer armario del paso al dormitorio. A 03:28 se ve la segunda franja entre la jamba del baño y la hoja abierta del pasillo. Sus anchuras se estiman en 46 y 24 cm. Medir ambos paños.",
      ...first,sy:150/55,crop:[639,311,822,449],
      // The room boundary crosses the open walk-through. Include the exposed
      // end of the recessed closet in the room where its finish is studied.
      outline:[[656,344],[692,344],[692,360],[760,360],[760,411],[656,411]],
      context:[{shape:box(693,334,760,357),label:"Armario"}],
      doors:[door(657,405,657,382,680,405),door(681,412,704,412,681,437)],
      gaps:[[[656,344],[692,344]]],
      wall:[[[692,344.5],[692,359.9]],[[671.5,411],[679.8,411]]],
      things:[rug(718,382,90,55,"Alfombra de yute · 55 × 90 cm","#b39a70"),
        fitted(727,360,191,12,"Frente de armario"),fitted(754,384,32,118,"Frente lateral"),
        item("chair",741,401,43,43,"Silla")],
      note:"Los 1,50 m impresos miden el tramo entre el armario y el tabique del baño. IMG_2968 (00:03, 00:24 y 03:28) sitúa los frentes, la silla y los dos accesos. Medir la luz entre los frentes con las puertas abiertas para colocar la pieza de yute."
    },
    "bano-suite":{
      ...first,sy:260/90,crop:[636,385,821,527],outline:box(656,415,761,502),doors:[door(681,415,704,415,681,438)],
      things:[
        item("rug",689,471,48,70,"Alfombrilla junto a la bañera",{when:"alfombrilla",color:"#c8b797"}),
        item("bath",669,469,69,166,"Bañera"),
        item("basin",709,493,91,47,"Mueble y lavabo"),
        item("wc",741,489,39,65,"Inodoro",{rotation:180}),
        item("bidet",751,415+27.5/(260/90),37,55,"Bidé junto al tabique del vestidor"),
        item("radiator",761-6/first.sx,447,12,58,"Radiador")
      ],wall:[[[658,418],[658,500]],[[658,500],[759,500]],[[759,500],[759,418]]],
      note:"Los 3,15 × 2,60 m impresos se refieren a la crujía y al tramo entre tabiques. Desde el vestidor, la tasación (pág. 25, imagen 20) muestra el lavabo enfrente, el inodoro a su lado, la bañera a la derecha y el radiador en la pared alicatada a la izquierda. Se estiman 58 cm de ancho y 12 cm de vuelo para el radiador. La inspección (pág. 36) confirma el encuentro bañera–lavabo. Al girar a la izquierda, IMG_2968 (00:53) muestra el bidé apoyado por la grifería en el tabique del vestidor, perpendicular a la pared del radiador. La báscula queda entre la punta del bidé y el radiador. Medir el radiador, las huellas de los sanitarios y el ancho libre de acceso."
    },
    "bano-familiar":{
      ...first,sy:335/113,crop:[504,332,656,496],outline:box(563,359,618,464),
      doors:[door(618,390,618,413,596,390)],
      things:[
        item("bath",590,372,70,153,"Bañera con mampara",{rotation:90}),
        item("basin",571,407,83,45,"Mueble y lavabo",{rotation:-90}),
        item("wc",573,447,37,59,"Inodoro",{rotation:-90}),
        item("bidet",608,447,37,55,"Bidé",{rotation:90}),
        item("radiator",590,462,55,10,"Radiador entre los sanitarios")
      ],wall:[[[565,389],[565,460]],[[565,361],[615,361]]],
      note:"El plano acota un tramo de 3,35 m y permite estimar un ancho interior de 1,6 m. En IMG_2968 (03:56) el espejo del lavabo refleja la puerta. La bañera queda a su derecha al girar (04:00) y, en el otro extremo, inodoro y bidé se enfrentan junto al radiador (03:44). La inspección (pág. 36, imagen 171) confirma la mampara junto al lavabo. Las huellas y separaciones son aproximadas. La ducha de la pág. 10 del dossier es una opción de reforma."
    },
    pasillo:{
      ...first,crop:[512,303,702,640],outline:[[621,333],[653,333],[653,609],[610,609],[610,575],[596,575],[596,505],[610,505],[610,469],[621,469]],
      context:[{shape:box(564,469,594,606),label:"Esc."}],
      wall:[[[651,409],[651,502]]],
      gaps:[[[622,333],[648,333]],[[621,390],[621,413]],[[653,382],[653,406]],[[653,511],[653,532]],[[622,609],[648,609]]],
      things:[rug(638,510,65,180,"Pasillera · 65 × 180 cm","#bea789"),
        item("table",647,555,29,79,"Consola junto al rellano")],
      note:"El paso estrecho junto al baño mide aproximadamente 1,0 m al leer el dibujo. La cota de 4,25 m corresponde al tramo junto a la escalera. IMG_2966 (00:11,6) e IMG_2967 (00:45,9) muestran desde extremos opuestos la sucesión de puertas. En IMG_2966 (00:07) se ve la consola junto a la escalera, a la izquierda al mirar al cuarto de invitados. Medir la anchura libre y el fondo de la consola."
    },
    "terraza-dormitorios":{
      ...first,sy:3,crop:[527,117,794,247],outline:box(558,135,765,207),
      wall:[[[559,137],[764,137]],[[559,139],[559,204]],[[763,139],[763,204]]],
      windows:[[[583,207],[636,207]],[[685,207],[739,207]]],
      things:[item("ac",614,201,77,32,"Unidad exterior"),
        item("rack",623,145,110,52,"Tendedero",{when:"tendedero"})],
      note:"El plano acota 6,05 m de fachada, repartidos en 2,90 y 3,15 m. El fondo se estima en unos 2,0 m por proporción. La inspección (págs. 12 y 16) y el tramo de IMG_2968 (02:00–02:54) sitúan la unidad bajo la ventana y el tendedero junto al pretil. Verificar el fondo con las mallorquinas abiertas."
    },
    buhardilla:{
      wallNote:"La muestra corresponde al pie de los pilares junto a la escalera y el escritorio. Sus ejes quedan por situar en la planta.",
      sx:605/200,sy:1225/386,crop:[851,302,1172,749],
      outline:[[924,333],[1108,333],[1108,588],[1007,588],[1007,702],[924,702],[924,612],[958,612],[958,514],[973,514],[973,476],[924,476]],
      windows:[[[972,333],[1063,333]]],
      things:[rug(971,405,70,150,"Alfombra junto al sofá · 70 × 150 cm","#b6a281"),
        item("sofa",1009,406,184,86,"Sofá del estar",{rotation:-90}),
        item("console",989,406,148,30,"Consola detrás del sofá",{rotation:90}),
        item("coffee-table",1047,406,100,54,"Mesa de centro",{rotation:-90}),
        item("coffee-table",1010,445,44,44,"Mesa auxiliar"),
        fitted(1100,405,47,268,"Mueble del estar"),
        item("recliner",1035,467,74,85,"Butaca azul junto al sofá",{rotation:180}),
        item("recliner",1062,467,74,85,"Butaca azul junto al equipo de música",{rotation:180}),
        item("shelved-radiator",1102,462,83,35,"Radiador bajo la librería junto al equipo de música",{rotation:90}),
        item("stereo",1099,510,220,46,"Equipo de música bajo la pendiente",{rotation:90}),
        item("reading-chair",996,571,65,64,"Sillón de rayas junto al escritorio",{rotation:90}),
        item("rail",948,475,144,7,"Barandilla hacia el estar"),
        item("rail",959,560,7,288,"Barandilla lateral de la escalera"),
        item("rail",940,613,95,7,"Barandilla al fondo del estudio"),
        item("desk",996,640,260,64,"Mesa de trabajo junto a la barandilla",{rotation:90}),
        item("chair",980,643,44,45,"Silla de trabajo",{rotation:-90}),
        item("low-storage",974,694,172,45,"Armario bajo el faldón",{rotation:180})],
      note:"El plano acota 6,05 m de ancho exterior. La cadena izquierda suma 3,15 m de terraza y 12,25 m de interior. La cota total de 14,40 m del otro lateral no concuerda con esa suma. Se calibra el interior con los 12,25 m de la izquierda y se estima el retranqueo por proporción hasta medirlo. La visita del 10/12/2026 muestra el sofá frente al televisor y las dos butacas en ángulo recto (13:51:40 y 13:51:42). Se ve un radiador bajo las baldas del lado de la ventana y otro junto al equipo de música bajo el faldón. La mesa de trabajo sigue la pared a la izquierda de la barandilla al mirar hacia el fondo (13:51:13). Son huellas aproximadas. Medir sofá, paso y altura libre."
    },
    "terraza-buhardilla":{
      sx:605/200,sy:315/116,crop:[862,164,1159,357],outline:box(921,217,1110,323),
      wall:[[[923,219],[1108,219]],[[923,219],[923,320]],[[1108,219],[1108,320]]],
      windows:[[[972,323],[1063,323]]],things:[item("hose",1097,311,39,39,"Manguera enrollada",{when:"manguera"})],
      note:"Las cotas de 6,05 × 3,15 m describen el rectángulo exterior. El vuelo del alero y el paso útil bajo la pendiente deben medirse. La tasación (pág. 28, imagen 28) muestra la manguera desde la corredera. La inspección (pág. 12, imagen 65) documenta el desagüe del extremo opuesto. Las butacas del dossier siguen pendientes de comprobar."
    },
    trastero:{
      schematic:true,sx:1,sy:1,crop:[115,73,1183,830],outline:box(0,0,400,310),gaps:[[[92,310],[172,310]]],
      things:[fitted(223,24,200,40,"Estanterías del fondo"),
        desk(360,27,73,49,"Mesa / banco"),item("boxes",242,172,80,67,"Bultos y sillas",{when:"bultos"})],
      wall:[[[326,2],[396,2]]],edges:[[129,293,"Acceso"]],
      title:"Disposición desde la puerta · sin escala",original:"Plantas documentadas",
      note:"El sótano queda fuera de las tres plantas dibujadas. La puerta, las estanterías y los objetos se reconocen en la tasación (pág. 32, imágenes 37 y 38) y el dossier (pág. 12). La hipótesis de una baldosa de 40 cm orienta la foto. Faltan el largo y el ancho interiores, la luz de puerta y una baldosa medida."
    }
  };
  window.housePlanData=rooms;
  // Plans, captions and 3D use the same furniture subset, including empty layouts.
  window.housePlanItems = (model,state) => (model?.things ?? []).filter(item =>
    (!item.when || state.toggles?.[item.when]) &&
    (!item.layout || item.layout===state.layout) &&
    (!item.layouts || item.layouts.includes(state.layout))).map(item=>{
      if(item.kind!=="media-cabinet" || !state?.cinema)return item;
      const {width:w,depth:d,height:h}=window.salonFireplace.cabinetSize(state.cinema);
      // Keep the back against the same wall as the front moves.
      return {...item,w,d,h,x:item.x+(d-item.d)*item.planUnitsPerCm/2};
    });

})();
