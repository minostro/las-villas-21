"use strict";

// Coordinates refer to the 1350 × 983 drawing used in room-guide.js. The first
// point estimates the camera and the second gives its sightline. Distinct photos
// retain their own records. An absent ray means the evidence cannot locate it.
window.houseCameraGuide = (() => {
  const dossier = (page, file, label) => ({
    page, file: "design/dossier-images/current/page-" + file, label
  });
  const door = dossier(9, "09-01.jpg", "Entrada y escalera");
  const bath = dossier(10, "10-01.jpg", "Baño familiar y aseo");
  const terraces = dossier(13, "13-01.jpg", "Porche y terrazas");
  const stairs = dossier(64, "64-02.jpg", "Rellano y primer tramo");
  const sight = (points, note, refs = []) => ({points, note, refs});
  const exterior = (note, towardHouse, refs = []) => ({
    points: towardHouse ? [248,734,248,701] : [248,701,248,734],
    facade: true, note, refs
  });
  const whiteHall = ["design/renders/landing/study-055.png","Puertas en blanco hacia el rellano · cámara cercana",[520,53,495,704]];
  const whiteBedroom = ["design/renders/landing/study-055.png","Puertas en blanco hacia el dormitorio",[520,774,495,746]];
  const gardenFront = dossier(56, "56-01.jpg", "Suelo y mesa hacia el jardín");
  const gardenBack = dossier(56, "56-02.jpg", "Contracampo desde el césped");
  const gallery = {
    "terraza-entrada": {
      "page-33-im40.jpg": exterior("Desde el patio se reconoce la puerta de la casa y el retranqueo hacia la cocina.",true),
      "patio-IMG_2957.jpg": sight(null,"Vista desde la calle hacia la cancela y la fachada. La posición de la cámara queda fuera de la lámina acotada."),
      "patio-IMG_2959.jpg": exterior("Desde el patio, mirando hacia arriba, se ven la hoja de madera abierta, los canes del tejaroz, las contraventanas y la canasta.",true),
      "page-12-image67.jpg": exterior("Desde la casa se ven la cara interior de la cancela, los dos escalones y el cuarto técnico. La inspección repite el detalle de la cancela en la pág. 43, imagen 197.",false),
      "patio-fachada-inspeccion.jpg": exterior("Desde el lateral se ven la puerta principal, el paso hacia la cocina y la jardinera. La pág. 13, imagen 70, reproduce esta misma fotografía de la pág. 1 a menor tamaño.",true),
      "patio-IMG_2958-15s.webp": exterior("Desde la cancela se mira al desagüe y la entrada. Fotograma extraído del vídeo de la visita a 00:15.",true,[
        dossier(24,"24-02.jpg","Estudio del patio en el dossier"),
        dossier(42,"42-04.jpg","Estudio del carrete A en la fachada · encuadre reinterpretado")
      ]),
      "visita-0050.webp": sight(null,"La puerta ventilada se sitúa junto a la hoja oscura, debajo de la cubierta. Este detalle queda fuera de la lámina acotada."),
      "IMG_2958-06s.webp": sight(null,"La cámara recorre la jardinera desde la cancela hacia la fachada. Se reconocen el respiradero, el árbol y la chimenea. Este detalle queda fuera de la lámina acotada."),
      "visita-0620.webp": sight(null,"El remate alto junto al vestíbulo baja en un escalón hacia la cancela. Este detalle queda fuera de la lámina acotada."),
      "visita-0750.webp": sight(null,"Se ve de cerca la puerta de instalaciones que queda bajo la cubierta de la cancela. Este detalle queda fuera de la lámina acotada."),
      "page-14-image75.jpg": sight(null,"Vista vertical del sumidero de la terraza delantera; la inspección identifica la estancia. El detalle no fija el sentido de cámara en planta."),
      "page-18-image91.jpg": exterior("Se reconocen las contraventanas de la cocina. El encuadre cerrado muestra la carpintería exterior.",true),
      "page-29-im31.jpg": sight(null,"Desde el paso común se ven el número 21 y la cara exterior de la cancela."),
      "page-43-image198.jpg": {...sight(null,"La cubierta de teja y sus pilares se ven desde fuera de la propiedad."),rotation:90},
      "page-45-image208.jpg": {...sight(null,"Toma desde el paso común bajo la cubierta. Más allá de la hoja cerrada se reconoce el tablero de la canasta."),rotation:90}
    },
    vestibulo: {
      "page-30-im34.jpg": sight([258,652,261,570],"El primer tramo queda a la izquierda y el pasillo conduce a las dobles puertas del salón."),
      "pasillo-desde-aseo.jpg": sight([274,466,263,537],"Desde la puerta del aseo se mira por el pasillo hacia la entrada."),
      "puerta-frontal.webp": sight([249,650,245,698],"Desde el vestíbulo se ven la hoja de entrada y el fijo acristalado.",[door]),
      "pie-de-escalera.webp": sight([228,650,222,595],"El arranque de madera y el pasamanos sitúan el primer peldaño.",[door]),
      "eje-desde-salon.jpg": sight([263,424,263,500],"Las dos hojas del salón enmarcan el pasillo en dirección a la entrada."),
      "page-19-image95.jpg": sight([258,659,244,698],"La hoja abierta y el fijo de vidrio se ven desde dentro.",[door]),
      "IMG_2963-35s-armario.jpg": sight([257,467,223,457],"El armario está frente al aseo, al lado de las dobles puertas del salón.")
    },
    porche: {
      "comedor-desde-salon.jpg": sight([309,199,310,140],"Desde la corredera, la mesa queda entre la cámara y el césped.",[gardenFront,terraces]),
      "comedor-desde-jardin.jpg": sight([319,114,311,175],"Desde el césped se ven la mesa y, detrás, la corredera del salón.",[gardenBack]),
      "2962-046-corredera-cerrada.jpg": {...sight([308,233,311,174],"La cámara permanece dentro del salón, detrás del cristal cerrado."),
        study:["design/renders/garden-porch/study-048.png","Estudio 048 del umbral"]},
      "page-16-image82.jpg": sight([236,157,327,154],"El césped queda a la izquierda y la reja del salón a la derecha."),
      "page-23-image115.jpg": {...sight([382,168,287,165],"La corredera queda a la izquierda y el jardín a la derecha. Dos sillas ocupan cada lado largo y una cada cabecera.",[gardenBack]),
        plan:["design/proposals/garden-porch/mesa-lateral/terra/lateral-planta.jpg","Planta de seis plazas · 90 cm entre mesa y pared; unos 11 cm detrás de las sillas retiradas 30 cm"],
        study:["design/proposals/garden-porch/mesa-lateral/fotografias/seis-plazas.webp","Estudio de seis plazas · TA005 en 7A"]},
      "page-24-im15.jpg": {...sight([305,96,308,158],"Se ve la fachada completa desde el fondo del césped, más allá del porche dibujado."), outside:true},
      "page-24-im12.jpg": sight([365,192,303,130],"La mesa se cruza en diagonal y el raíl separa pavimento y césped."),
      "page-20-image99.jpg": sight([351,138,311,199],"Desde el lado del jardín se ve la reja parcialmente extendida."),
      "page-45-image207.jpg": sight([244,130,310,85],"La franja de pavimento y la celosía señalan el borde del césped."),
      "2962-001-umbral.jpg": sight([266,423,294,294],"La cámara está en las dobles puertas del salón. La corredera del porche se ve al fondo."),
      "cesped.jpg": sight([322,119,323,76],"El raíl queda bajo la cámara, orientada perpendicularmente hacia el césped."),
      "jardin.jpg": sight([362,126,285,126],"Se sigue el raíl con el césped y el paso pavimentado a la derecha."),
      "comedor.jpg": sight([359,193,288,144],"El muro lateral y la mesa enmarcan el césped en diagonal."),
      "vuelta.jpg": sight([316,114,310,181],"Desde el jardín se mira hacia las hojas acristaladas del salón."),
      "page-14-image76.jpg": sight(null,"Se ve una esquina de césped y celosía. La imagen no permite situar qué esquina es."),
      "IMG_2962-103s-contraventana.jpg": sight(null,"Detalle de la contraventana en el umbral. El encuadre cerrado no fija el sentido de cámara.")
    },
    aseo: {
      "IMG_2963-25p25s-salida-aseo.jpg": sight([320,463,285,464],"Desde el interior del aseo se ve el paso al vestíbulo."),
      "aseo-puerta.jpg": sight([281,464,320,460],"La cámara mira al lavabo y al inodoro a través de la puerta del pasillo."),
      "aseo-lavabo.jpg": sight([299,465,321,455],"La cámara acaba de entrar desde el pasillo y encuadra el lavabo.",[bath]),
      "IMG_2963-15s-radiador.jpg": sight([311,452,335,472],"Desde el lavabo se gira a la derecha hacia el radiador. La pared se deduce del recorrido entre 00:10 y 00:16.")
    },
    escalera: {
      "escalera-tramo.jpg": sight([225,624,225,554],"Desde el vestíbulo se mira de frente al primer tramo.",[stairs]),
      "rellano.jpg": sight([630,541,630,596],"Desde el rellano se mira hacia el cuarto de invitados, junto al arranque del tramo superior.",[stairs]),
      "page-34-image161.jpg": sight(null,"La balaustrada identifica el rellano. El encuadre no sitúa el tramo con certeza."),
      "page-34-image163.jpg": sight(null,"Toma en picado sobre el hueco. La proyección horizontal queda sin determinar."),
      "IMG_2963-55p55s-balaustrada.jpg": sight([266,625,224,599],"Giro desde el vestíbulo hacia la barandilla al pie del primer tramo."),
      "IMG_2966-4s-rellano.jpg": sight([634,535,599,484],"Desde la primera planta se mira al hueco del tramo inferior.",[]),
      "balaustrada.jpg": {...sight([633,549,591,504],"Hacia la balaustrada y la bajada desde el rellano de dormitorios."), study:["design/renders/stairs/study-062.png","Propuesta de barandilla y suelo en el rellano"]},
      "subida.jpg": sight([224,623,224,557],"Vista en el eje del tramo que sube desde el vestíbulo.",[stairs])
    },
    pasillo: {
      "rellano-pasillo.jpg": sight([634,571,635,486],"Desde la consola y la escalera se mira a las habitaciones del fondo."),
      "pasillo-rellano.jpg": sight([636,354,636,422],"Desde la puerta del dormitorio infantil se ve la consola del rellano."),
      "IMG_2968-219s-puerta-bano.jpg": sight([655,392,615,396],"El recorrido cruza desde el vestidor al baño que queda enfrente."),
      "pasillo-43.jpg": {...sight([637,341,636,411],"El umbral infantil enmarca el corredor que termina junto a la escalera."),study:whiteHall}
    },
    principal: {
      "lado-cama.jpg": sight([683,309,748,266],"Desde el paso junto a la cama se mira hacia el cabecero.",[dossier(58,"58-02.jpg","Cabecero y cama"),dossier(4,"04-01.jpg","Dormitorio principal · antes y después")]),
      "desde-ventana.jpg": sight([714,222,687,324],"Desde la terraza se ve el paso entre la cama y la cómoda hacia el vestidor.",[dossier(57,"57-01.png","Suelo continuo junto a la cama")]),
      "hacia-cama.jpg": sight([677,348,704,246],"Desde la salida del vestidor se mira hacia la puerta de la terraza."),
      "IMG_2968-104s-umbral-terraza.jpg": sight([719,237,713,201],"La hoja abierta y la guía de la puerta sitúan el umbral exterior.")
    },
    vestidor: {
      "IMG_2968-217p2s-salida-vestidor.jpg": sight([699,394,651,394],"El giro hacia la salida sitúa el umbral junto a los armarios."),
      "vestidor-desde-puerta.jpg": sight([660,383,728,384],"Desde el distribuidor se mira al interior del vestidor y sus frentes."),
      "vestidor-hacia-bano.jpg": sight([683,362,706,411],"La puerta del baño queda frente a la cámara que viene del dormitorio."),
      "IMG_2968-24s-armario-abierto.jpg": sight(null,"Se ve el interior del armario junto a la silla. El detalle no permite fijar su tramo.")
    },
    "bano-suite": {
      "page-25-im20.jpg": sight([695,420,710,484],"El umbral del vestidor enmarca el lavabo frente a la puerta y la bañera al lado."),
      "page-36-image170.jpg": sight([713,477,671,447],"La cámara gira desde el lavabo a la bañera, con la puerta del vestidor visible a su lado."),
      "page-36-image169.jpg": sight([710,450,715,488],"Vista frontal del inodoro y el mueble bajo el espejo."),
      "IMG_2968-48s-entrada-suite.jpg": {...sight([697,425,710,485],"El vídeo entra desde el vestidor y muestra el lavabo y el radiador.",[dossier(8,"08-01.jpg","Lavabo y radiador · antes y después")]),study:["design/dossier-images/current/page-08-01.jpg","Propuesta de lavabo · encuadre reinterpretado",[749,140,823,705]]},
      "IMG_2968-53s-bide-suite.jpg": sight([711,449,745,423],"Al entrar desde el vestidor, el bidé apoya contra el tabique de la puerta. El radiador está en la pared perpendicular."),
      "IMG_2968-72s-banera-suite.jpg": sight(null,"La cámara desciende al borde de la bañera. La dirección sobre el plano es incierta.")
    },
    "terraza-dormitorios": {
      "page-12-image66.jpg": sight([715,180,616,180],"La fachada queda a la izquierda y el pretil a la derecha."),
      "page-16-image83.jpg": sight([595,171,693,178],"Vista inversa bajo el toldo, con la fachada a la derecha."),
      "page-42-image194.jpg": sight([631,176,614,201],"La inspección muestra la unidad exterior bajo la ventana contigua al dormitorio principal."),
      "page-27-im25.jpg": sight([720,173,616,173],"Vista transversal entre las contraventanas a la izquierda y el pretil a la derecha."),
      "IMG_2968-120s-desde-puerta.jpg": sight([721,204,737,165],"Desde la puerta del dormitorio principal se mira al pavimento y al pretil."),
      "IMG_2968-132s-fachada.jpg": sight([721,158,675,201],"La cámara sigue la fachada bajo el toldo en dirección a la unidad exterior."),
      "IMG_2968-151s-sobre-pretil.jpg": sight([712,144,714,104],"Desde el pretil se mira hacia fuera, por encima de la cubierta vecina."),
      "IMG_2968-174s-umbral.jpg": sight([721,169,717,208],"Desde la terraza se vuelve hacia el hueco del dormitorio principal."),
      "pag-13-rincon-terraza.webp": {...sight([721,201,739,163],"Las lamas y el paño del pretil sitúan la vista junto al umbral de la suite.",[terraces]),study:[terraces.file,"Rincón de lectura · dossier, pág. 13",[537,694,435,383]]}
    },
    infantil: {
      "infantil-original.jpg": sight([635,336,609,234],"Desde la puerta, el escritorio queda bajo la ventana al otro extremo.",[dossier(59,"59-02.jpg","Cama y escritorio"),dossier(5,"05-01.jpg","Dormitorio infantil · antes y después")]),
      "infantil-hacia-pasillo.jpg": sight([608,239,633,322],"Entre la cama y el armario se ve la puerta del pasillo."),
      "page-32-image151.jpg": sight([609,291,606,234],"El cabecero queda a la izquierda y la ventana detrás de la mesa."),
      "page-25-image123.jpg": sight([606,275,614,328],"Desde la cama, la puerta y el retranqueo del armario coinciden con IMG_2967 en 00:38."),
      "page-27-image130.jpg": sight([634,309,606,329],"Desde junto a la puerta se ve de lado el resalto del armario y su encuentro con el techo."),
      "IMG_2967-17s-escritorio.jpg": sight([583,274,614,226],"Desde el lateral de la cama se ve el escritorio bajo la ventana."),
      "IMG_2967-25s-estantes.jpg": sight([612,270,636,227],"Las estanterías se ven junto al escritorio, a la derecha de la ventana."),
      "umbral.jpg": {...sight([634,367,619,284],"El marco de la puerta y la ventana alinean el pasillo y el cuarto.",[dossier(57,"57-03.png","Continuidad en el umbral del cuarto")]),study:whiteBedroom},
      "hacia-pasillo.jpg": {...sight([631,306,637,377],"Desde el interior se encuadra la puerta hacia el corredor."),study:whiteHall}
    },
    invitados: {
      "invitados-original.jpg": sight([633,615,611,686],"Desde la entrada se miran las dos camas y la ventana.",[dossier(60,"60-03.jpg","Dos camas y paso junto a la entrada"),dossier(6,"06-01.jpg","Invitados · antes y después")]),
      "invitados-desde-ventana.jpg": sight([625,684,647,657],"Desde los pies de cama se ve el espejo en el lateral que queda a la izquierda al entrar."),
      "page-27-im24.jpg": sight([634,640,585,677],"La ventana queda al fondo y las camas ocupan el lateral contiguo."),
      "IMG_2964-13s-dos-camas.jpg": sight([635,683,576,650],"Desde la zona de ventana se gira hacia los cabeceros de las dos camas."),
      "IMG_2964-32s-lamas.jpg": sight([598,679,606,705],"La cámara se aproxima a las lamas de la ventana."),
      "IMG_2964-57s-hacia-armario.jpg": sight([633,686,582,635],"Desde la ventana se ven las camas y el armario al fondo.")
    },
    flexible: {
      "flexible-original.jpg": sight([661,526,728,540],"Desde el umbral se ve el cabecero, con la mesa y la ventana al lado.",[dossier(61,"61-02.jpg","Cama y escritorio"),dossier(7,"07-01.jpg","Cuarto flexible · antes y después")]),
      "page-32-image152.jpg": sight([713,522,729,588],"La mesa y la ventana quedan junto al lateral de la cama."),
      "flexible-frente-armario.jpg": sight([732,534,680,532],"Desde el lado del cabecero se sigue el paso entre la cama y el armario hacia la puerta."),
      "IMG_2965-14s-escritorio.jpg": sight([705,551,717,600],"La mesa se sitúa bajo la ventana que da a la fachada delantera."),
      "IMG_2965-20s-hacia-rellano.jpg": sight([682,530,636,532],"Desde el cuarto se ve la balaustrada al otro lado de la puerta."),
      "IMG_2965-41s-escritorio-regreso.jpg": sight([683,534,716,595],"Desde el armario se vuelve a mirar la ventana y el escritorio."),
      "page-17-image86.jpg": sight([682,536,739,538],"El cabecero y el cuadro quedan al fondo con la estantería a un lado.")
    },
    "bano-familiar": {
      "page-36-image171.jpg": sight([590,436,574,390],"Desde los sanitarios se mira hacia el lavabo, frente a la puerta, y la mampara contigua. El espejo y el vídeo a 03:55 sitúan ese frente."),
      "familiar-bide.jpg": sight([598,405,586,452],"Al entrar se gira hacia el bidé y el radiador, en el extremo opuesto a la bañera.",[bath]),
      "IMG_2968-240s-banera-frontal.jpg": sight([596,399,596,368],"La cámara mira de frente a la bañera con la mampara a la izquierda y la toalla rosa a la derecha.",[bath]),
      "IMG_2968-245s-mampara.jpg": sight([579,394,590,365],"Desde el lavabo se gira hacia la grifería, en el extremo de la bañera junto a la mampara.")
    },
    buhardilla: {
      "estar-origen.jpg": sight([957,474,1005,353],"Desde la balaustrada se mira al estar y a la corredera de la terraza.",[dossier(62,"62-01.jpg","Estar hacia la terraza"),dossier(11,"11-01.jpg","Estar y rincón de trabajo")]),
      "page-28-im27.jpg": sight([1016,344,989,472],"Desde la terraza se mira al extremo opuesto, con la escalera a la derecha."),
      "trabajo-origen.jpg": sight([977,618,952,681],"La mesa y el mueble bajo sitúan el estudio al fondo, bajo la pendiente.",[dossier(63,"63-03.jpg","Escritorio bajo el faldón"),dossier(11,"11-01.jpg","Estar y rincón de trabajo")])
    },
    "terraza-buhardilla": {
      "page-28-im28.jpg": sight([1000,308,1082,288],"A lo largo de la terraza, el pretil queda a la izquierda y el alero a la derecha."),
      "page-12-image65.jpg": sight([1036,272,965,297],"Vista inversa del encuentro con el sumidero, junto al faldón."),
      "pag-13-terraza-alero.webp": {...sight([963,285,1045,305],"Desde el lateral se mira bajo el alero con el pretil a la izquierda.",[terraces]),study:[terraces.file,"Butacas bajo el alero · dossier, pág. 13",[537,1187,434,336]]}
    },
    trastero: {
      "trastero-puerta.jpg": sight(null,"Vista desde la puerta hacia el espacio central.",[dossier(12,"12-01.jpg","Trastero · antes y después")]),
      "page-32-im38.jpg": sight(null,"Vista interior hacia las estanterías."),
      "page-15-image79.jpg": sight(null,"Desde el garaje se ve el acceso al trastero."),
      "page-32-im37.jpg": sight(null,"El número 21 sitúa la plaza junto al acceso.")
    }
  };
  return gallery;
})();
