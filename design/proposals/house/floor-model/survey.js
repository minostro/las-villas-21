"use strict";

// Coordinates are on the 1350 × 983 reference sheet (same axes as the camera
// catalogue). Metres increase to the right and towards the street. Use one
// calibration per storey, including for adjoining rooms and threshold reveals.
(() => {
  const plans = window.housePlanData;
  const levels = {
    ground: {name: "Planta baja", x0:197, y0:207, mx:6.05/221, mz:7/228, stations:[[207,0],[435,7],[612,12.30],[705,15.40]], elevation:0},
    first: {name: "Primera planta", x0:557, y0:212, mx:6.05/209, mz:12/400, stations:[[212,0],[360,4.45],[414,5.95],[504,8.55],[612,12],[713,15.40]], elevation:2.86},
    attic: {name: "Buhardilla", x0:916, y0:210, mx:6.05/200, mz:15.40/501, stations:[[210,0],[325,3.15],[711,15.40]], elevation:5.72},
    cellar: {name: "Sótano", x0:0, y0:0, mx:.01, mz:.01, elevation:-2.70}
  };
  const rooms = {};
  function position(id, [x, y]) {
    const {x0,y0,mx,mz,stations} = levels[rooms[id].level];
    let z=(y-y0)*mz;
    if (stations) {
      // Interpolate between the witnesses of each printed span. All spaces
      // at a given paper Y share that same coordinate, including on returns.
      const next = stations.findIndex(([py],i)=>i>0 && y<=py);
      const upper = next===-1 ? stations.length-1 : next;
      const [y1,z1]=stations[upper-1], [y2,z2]=stations[upper];
      z=z1+(y-y1)*(z2-z1)/(y2-y1);
    }
    return [(x-x0)*mx,z];
  }
  const rectangle = (x1,y1,x2,y2) => [[x1,y1],[x2,y1],[x2,y2],[x1,y2]];
  const line = (x1,y1,x2,y2) => [[x1,y1],[x2,y2]];
  const opening = (type,segment,sill=0,head=2.04,leaf=true) => ({type,segment,sill,head,leaf});
  const clearEdges = points => points.slice(1).map((p,i)=>opening("open",[points[i],p],0,3.10,false));
  const edge = (segment,height) => ({segment,height});
  const item = (kind,x,y,w,d,label,options={}) => ({kind,x,y,w,d,label,...options});
  const archive = "site/video-stills/";
  const modelMedia = "design/proposals/house/media/";
  const visit = time => ({id:"visita-13"+time.replace(".",""),image:"site/photos/visit-2026-12-10/web/2026-12-10 13."+time+".webp",
    source:"Visita del 10/12/2026 · 13:"+time.replace(".",":"),note:"Posición y encuadre aproximados a partir de la fotografía."});
  const video = (path,clip,time) => ({image:path,source:"IMG_"+clip+" · "+time});
  const still = (path,clip,time) => video(archive+path,clip,time);
  const inspection = (page,index) => ({image:"site/photos/building-survey/page-"+page+"-image"+index+".jpg",source:"Inspección · pág. "+Number(page)+", imagen "+index});
  const appraisal = (page,index) => ({image:"site/photos/appraisal/page-"+page+"-im"+index+".jpg",source:"Tasación · pág. "+Number(page)+", imagen "+index});
  const camera = (name,at,to,source,options={}) => ({name,at,to,eye:1.55,fov:64,pitch:-5,...source,...options});
  function room(id,level,cameras,note,options={}) {
    rooms[id] = {level,model:plans[id],height:2.55,exterior:false,cameras,note,...options};
  }

  room("principal","first",[
    camera("Del vestidor a la terraza",[677,348],[704,246],still("primary-bedroom/hacia-cama.jpg",2968,"01:24"),{positionRoom:"vestidor",note:"La cámara mira al dormitorio desde el paso abierto junto al costado del armario."}),
    camera("Desde la terraza hacia el vestidor",[714,225],[686,324],still("primary-bedroom/desde-ventana.jpg",2968,"03:05")),
    camera("Hacia el cabecero",[682,308],[748,266],still("primary-bedroom/lado-cama.jpg",2968,"01:31"))
  ],"La cama tiene el cabecero en la medianera. Enfrente quedan el televisor y la repisa sobre el radiador. La corredera comunica con la terraza, mientras el vano sin hoja conduce al vestidor. Cama, repisa, alturas y espesor de la fachada son estimaciones.",{
    openings:[opening("slider",line(685,219,739,219),0,2.14),opening("open",line(656,344,692,344),0,2.55,false)]
  });
  room("infantil","first",[
    camera("Desde la puerta hacia el escritorio",[635,326],[609,234],visit("46.42"),{pitch:-12,fov:69}),
    camera("Armario y cabecero",[616,260],[582,313],visit("46.37"),{pitch:-10}),
    camera("Del escritorio al pasillo",[611,243],[633,326],video(modelMedia+"bedrooms/infantil-hacia-pasillo.jpg",2967,"00:38"))
  ],"El escritorio continúa bajo la ventana, entre dos estanterías. La cama mira al lateral de la repisa y del radiador. Desde la puerta se ve el escritorio y, en el contracampo, el frente empotrado junto a la salida. Confirmar alféizar, luz de paso y fondo del tablero.",{
    openings:[{...opening("window",line(584,219,636,219),.86,2.12),shutters:true,shutterColor:0xe9e5d6}]
  });
  room("invitados","first",[
    camera("Las dos camas desde la entrada",[633,634],[606,678],visit("50.23"),{pitch:-12,fov:74}),
    camera("Desde el umbral hacia las camas",[635,607],[621,686],visit("50.21"),{
      positionRoom:"pasillo",pitch:-13,fov:78,note:"La hoja y la jamba se ven en primer término. El ojo se sitúa aproximadamente 12 cm antes de la cara interior del umbral. El campo vertical de 78° se estima a partir de la ventana y las camas."}),
    camera("Desde la ventana hacia el armario",[636,690],[583,632],visit("50.26")),
    camera("Hacia el espejo y el radiador",[637,687],[650,653],video(modelMedia+"bedrooms/invitados-desde-ventana.jpg",2964,"00:21"))
  ],"Las dos camas quedan en el mismo lateral frente a la repisa y al radiador. El espejo está sobre esa repisa. Las cortinas claras con ribete granate enmarcan las lamas exteriores. El ventilador se ve entre la puerta y la ventana. La cámara junto a la ventana ocupa el paso estrecho a los pies de ambas camas. Verificar los vuelos del radiador y del tablero.",{
    openings:[{...opening("window",line(580,703,635,703),.85,2.12),shutters:true,shutterColor:0xe9e5d6}]
  });
  room("flexible","first",[
    camera("Del umbral al cabecero",[662,525],[729,543],visit("44.37"),{pitch:-11,fov:67}),
    camera("Escritorio y ventana",[690,534],[720,601],visit("44.25"),{pitch:-12}),
    camera("Del cabecero hacia el armario",[732,533],[671,531],video(modelMedia+"bedrooms/flexible-frente-armario.jpg",2965,"00:38")),
    camera("Desde el cuarto hacia la escalera",[683,533],[638,529],visit("44.30"))
  ],"La ventana centra el escritorio. El radiador y su repisa ocupan el tramo entre el escritorio y la puerta del rellano. El armario queda junto al lateral largo de la cama. Confirmar fondo de los muebles y giro de las hojas.",{
    openings:[{...opening("window",line(684,609,741,609),.85,2.12),shutters:true,shutterColor:0xe9e5d6}]
  });
  room("vestidor","first",[
    camera("Desde el pasillo hacia los armarios",[663,390],[733,380],video(modelMedia+"bedrooms/vestidor-desde-puerta.jpg",2968,"00:03")),
    camera("Hacia la salida al distribuidor",[699,394],[651,394],still("index/IMG_2968-217p2s-salida-vestidor.jpg",2968,"03:37,2")),
    camera("Del dormitorio hacia la puerta del baño",[683,365],[703,411],video(modelMedia+"bedrooms/vestidor-hacia-bano.jpg",2968,"03:28"))
  ],"Se conservan los frentes de armario en L y la silla junto al acceso al baño. La puerta opuesta abre al pasillo frente al baño familiar. El dormitorio se alcanza por el extremo libre junto al armario. El ensayo de pared sigue el costado enlucido del armario y el machón junto a la puerta del baño. Confirmar sus anchos, el fondo de los frentes y las hojas.",{
    openings:[opening("open",line(656,344,692,344),0,2.55,false)]
  });
  room("bano-suite","first",[
    camera("Del vestidor al lavabo",[695,422],[710,491],appraisal(25,20),{pitch:-15}),
    camera("Del lavabo hacia la bañera y la salida",[713,476],[670,446],inspection(36,170),{pitch:-21}),
    camera("Bidé del lado de la entrada",[712,450],[751,424],still("index/IMG_2968-53s-bide-suite.jpg",2968,"00:53"),{pitch:-35})
  ],"En la entrada se ve el lavabo enfrente, el inodoro a su lado y la bañera a la derecha. El bidé apoya su grifería en el tabique del vestidor. La pared lateral contigua lleva el radiador, con la báscula entre este y la punta del bidé (IMG_2968, 00:50–00:59). Confirmar fondos y separaciones.");
  room("bano-familiar","first",[
    camera("Desde los sanitarios hacia el lavabo",[591,435],[574,390],visit("49.34"),{pitch:-14,fov:75}),
    camera("Hacia el bidé y el radiador",[598,405],[587,453],visit("49.30"),{pitch:-29}),
    camera("Hacia la bañera desde la entrada",[597,397],[593,369],visit("49.36"),{pitch:-22}),
    camera("Lavabo y espejo desde la puerta",[612,407],[570,407],visit("49.32"),{pitch:-9,fov:74})
  ],"El espejo del lavabo refleja la puerta. La bañera y la mampara cierran un extremo. En el otro, bidé e inodoro se enfrentan junto al radiador. Las orientaciones se comprueban al recorrer IMG_2968 entre 03:44 y 04:05. Medir el ancho de la mampara y las separaciones entre sanitarios.");
  room("pasillo","first",[
    camera("Desde el rellano hacia el dormitorio infantil",[634,571],[635,486],video(modelMedia+"upper/rellano-pasillo.jpg",2966,"00:11,6")),
    camera("Desde el dormitorio infantil al rellano",[636,350],[636,425],video(modelMedia+"upper/pasillo-rellano.jpg",2967,"00:45,9"))
  ],"Desde el dormitorio infantil se alinean el corredor, las puertas enfrentadas de los baños y el ensanchamiento junto a la escalera. La consola estrecha queda en la pared junto al dormitorio 2. Medir su vuelo y la altura del pasamanos.",{
    openings:clearEdges([[621,469],[610,469],[610,505],[596,505],[596,575],[610,575],[610,609]])
  });
  room("terraza-dormitorios","first",[
    camera("Desde la suite hacia la unidad exterior",[718,181],[615,181],inspection(12,66)),
    camera("Desde el fondo hacia la suite",[583,172],[695,179],inspection(16,83))
  ],"La unidad exterior está bajo la ventana del dormitorio infantil. La corredera de la suite permite el paso. Pretil, tendedero y toldo se reconocen en ambas direcciones. Altura de pretil y vuelo son estimaciones.",{
    exterior:true,height:.95,awning:true,
    openings:[opening("window",line(583,207,636,207),.86,2.12,false),opening("slider",line(685,207,739,207),0,2.14,false)],
    edges:[edge(line(558,207,765,207),2.55)]
  });

  // The footprint of the front courtyard is absent from the drawing. Extend
  // its two *documented* facade faces, retaining their 3.10 m setback. The
  // video-derived gate line is about 5.6 m beyond the hall. It is not a survey mark.
  room("terraza-entrada","ground",[
    // Optical poses fitted to both door headers, the front corner and kitchen
    // shutter. Each camera opens on the complete native frame at its recorded pitch.
    camera("Desde la entrada hacia la fachada",[298.2,836.4],[296.2,776.4],appraisal(33,40),
      {eye:1.16,pitch:8.05,photoFov:63.07}),
    camera("Desde la casa hacia la cancela",[236,754.8],[258.2,812.0],inspection(12,67),
      {eye:1.14,pitch:-7.2,photoFov:96.2}),
    camera("Fachada desde el lateral",[293.7,838.4],[286.4,778.7],
      {image:modelMedia+"ground/patio-fachada-inspeccion.jpg",source:"Inspección · pág. 1, imagen 14"},
      {eye:1.44,pitch:9.3,photoFov:87.85}),
    camera("Desde la cancela hacia el desagüe y la entrada",[260.6,842.2],[272.9,783.1],
      {image:modelMedia+"ground/patio-IMG_2958-15s.webp",source:"IMG_2958 · 00:15"},
      {eye:1.13,pitch:-8.81,photoFov:95.13})
  ],"El plano fija las fachadas escalonadas de cocina y vestíbulo. La visita del 10/12/2026 (13:04:11) muestra el fregadero exterior sobre la medianera, junto a la ventana de cocina. Las fotos sitúan la canasta junto a la puerta principal, la ventana junto a la salida de cocina, la jardinera lateral y la cancela. Esquema exterior: el recorrido IMG_2958 permite estimar un fondo de unos 5,6 m desde el vestíbulo hasta la cancela. La ventana de invitados queda sobre el cuerpo del vestíbulo y la del dormitorio 2 sobre la cocina. La inspección muestra la medianera alta, la celosía sobre el murete de la jardinera y la entrada cubierta de la cancela. Las posiciones de cámara, alturas de fachada y vuelos de tejaroces son aproximados. Medir fondo, retranqueos laterales y luz de cancela.",{
    exterior:true,height:1.75,parapetHeight:.97,
    edges:[edge(line(198,705,299,705),2.65),edge(line(299,705,299,612),2.65),edge(line(299,612,417,612),2.60)],
    openings:[{...opening("door",line(234,705,263,705),0,2.06),closed:true,sidelight:"right"},
      {...opening("door",line(309,612,335,612),0,2.10),closed:true},
      {...opening("window",line(347,612,397,612),1.13,2.18,false),shutters:true},
      {...opening("gate",line(232,873,267,873),0,1.85),closed:true}]
  });
  room("vestibulo","ground",[
    camera("De la entrada hacia el salón",[258,652],[261,570],appraisal(30,34)),
    camera("Hacia el acceso a la cocina",[252,502],[314,493],visit("05.41")),
    camera("Desde el aseo hacia la puerta de entrada",[274,466],[263,537],video(modelMedia+"ground/pasillo-desde-aseo.jpg",2963,"00:42,8"))
  ],"El primer tramo de escalera queda a mano izquierda al entrar. El armario está frente al aseo y las dobles puertas dan al salón. La salida de cocina abre hacia su interior desde la jamba próxima al aseo. Comprobar la altura de los dinteles y el paso entre rodapiés.",{
    height:2.60,openings:[opening("open",line(207,612,240,612),0,2.60,false),
      opening("open",line(241,508,241,612),0,2.60,false)]
  });
  room("aseo","ground",[
    camera("Desde el umbral hacia el lavabo",[295,470],[316,444],visit("13.01"),{
      pitch:-13,fov:85,eye:1.48,note:"Ojo junto a la jamba, unos 3 cm dentro de la estancia. Se dirige a la encimera y al inodoro que se ven juntos en la foto de la visita."}),
    camera("Del lavabo hacia el pasillo",[320,463],[285,464],visit("13.51"),{pitch:-13}),
    camera("Hacia el radiador junto a la cocina",[312,456],[330,473],still("index/IMG_2963-15s-radiador.jpg",2963,"00:15"),{pitch:-32})
  ],"IMG_2963 sigue el giro completo: el lavabo y el inodoro comparten el lateral que da al salón, el radiador ocupa la pared hacia la cocina y la salida vuelve al pasillo frente al armario. Confirmar las tres proyecciones en este recinto estrecho.",{height:2.55});
  room("escalera","ground",[
    camera("Al pie, mirando hacia la subida",[224,621],[224,555],still("stairs/subida.jpg",2963,"01:10"),{positionRoom:"vestibulo",note:"La cámara está en el vestíbulo, ante el primer peldaño.",pitch:7}),
    camera("Desde el rellano de dormitorios hacia la bajada",[632,535],[599,484],still("index/IMG_2966-4s-rellano.jpg",2966,"00:04"),{positionRoom:"pasillo",level:"first",note:"Cámara en el rellano de la primera planta, mirando el giro y el tramo inferior.",pitch:-13}),
    camera("Detalle de la barandilla",[289,599],[239,580],still("index/IMG_2963-55p55s-balaustrada.jpg",2963,"00:55,55"),{
      id:"barandilla",positionRoom:"vestibulo",eye:1.24,pitch:-4,fov:58,note:"Vista lateral reconstruida desde el vestíbulo. Las dimensiones de los balaustres son aproximadas."})
  ],"El plano dibuja un tramo longitudinal y giros en la caja. El vídeo de la planta baja muestra los peldaños de madera y la barandilla a mano derecha al subir. En la primera planta se ven juntos subida y bajada. El desnivel adoptado de 2,86 m por planta, las tabicas, los giros y las cotas del rellano son aproximados. Comprobarlos antes de decidir un revestimiento.",{height:2.86,stairwell:true,
    openings:[opening("open",line(208,611,239,611),0,2.86,false)],
    edges:[edge(line(240,478,240,611),0)]});

  // Keep the published Blender models' metric local frames: the living room
  // points to the garden (+Y); from the kitchen, +Y points to the front patio.
  // Its +X points left on the drawing. Both are anchored to the ground storey.
  const ground = levels.ground;
  const living = (x,y) => [308.5+x/ground.mx,325.4-y/ground.mz];
  const kitchenScaleZ=5.30/177;
  const kitchen = (x,y) => [352.8-x/ground.mx,437+(y+2.465)/kitchenScaleZ];
  const inScene = (frame,kind,x,y,w,d,label,options={}) =>
    item(kind,...frame(x,y),w,d,label,options);
  const sceneLine = (frame,x1,y1,x2,y2) => [frame(x1,y1),frame(x2,y2)];
  const livingItem = (...args) => inScene(living,...args);
  const kitchenItem = (...args) => inScene(kitchen,...args);
  const fireplace = window.salonFireplace;
  const {mantel,hearth,centre,cinema:{cabinet,sofa,projector}} = fireplace;
  const axis=centre/100;
  const livingModel = {
    tvBay:fireplace.tvBay,
    outline:[[-2.8,3.315],[2.8,3.315],[2.8,-3.315],[-2.8,-3.315]].map(p=>living(...p)),
    things:[
      livingItem("fireplace",-2.8+hearth.depth/200,fireplace.centreY/100,mantel.width,hearth.depth,
        "Chimenea de piedra",{rotation:-90,mantel,hearth}),
      livingItem("media-cabinet",-2.8+(cabinet.setback+cabinet.depth/2)/100,axis,cabinet.width,cabinet.depth,
        "Mueble bajo de roble",{rotation:-90,h:cabinet.heights[0],planUnitsPerCm:.01/ground.mx}),
      livingItem("projection",-2.79,axis,fireplace.tvBay.width,1,
        "Proyección sobre la pared",{rotation:-90,elevation:true}),
      livingItem("projector",-2.8+(projector.distance+12.5)/100,projector.centreY/100,projector.standWidth,projector.standDepth,
        "BenQ TK705i junto al sofá",{rotation:-90}),
      livingItem("sofa",-2.8+sofa.centreFromWall/100,sofa.centreY/100,sofa.width,sofa.depth,"Sofá frente a la chimenea",{rotation:90}),
      livingItem("coffee-table",.47,.59,64,156,"Mesa de centro de roble"),
      livingItem("pouf",-.59,-1.06,87,87,"Puf verde izquierdo",{when:"pufs"}),
      livingItem("pouf",.48,-1.08,87,87,"Puf verde derecho",{when:"pufs"}),
      livingItem("dining-table",.40,-2.49,178,85,"Mesa de roble del comedor")
    ],
    doors:[],windows:[],gaps:[],wall:[]
  };
  for (const x of [-.08,.92]) {
    livingModel.things.push(livingItem("chair",x,-2.98,44,52,"Silla del comedor",{rotation:180}),
      livingItem("chair",x,-1.91,44,52,"Silla del comedor",{rotation:0}));
  }
  const livingSlider = sceneLine(living,-1.30,3.315,1.30,3.315);
  room("salon","ground",[
    camera("Del umbral al jardín",living(1.66,-3.235),living(-.08,1.70),still("living-room/2962-001-umbral.jpg",2962,"00:01"),{eye:1.56,note:"Cámara métrica de la vista acceso del salón, próxima al umbral identificado en el vídeo."}),
    camera("Desde el ventanal hacia el comedor",living(.04,3.225),living(0,-2.20),inspection(24,119),{eye:1.56}),
    camera("Del estar hacia el aparador y las puertas",[309,321],[314,429],visit("14.45"),{eye:1.56}),
    camera("Frente a la chimenea",living(1.37,-.43),living(-2.2,.69),visit("14.54"),{eye:1.56}),
    camera("Desde el sofá · proyección",living(-2.8+sofa.centreFromWall/100,sofa.centreY/100),living(-2.8,1.07),inspection(31,147),
      {id:"cine-sofa",eye:1.12,fov:49,pitch:-2,note:"Posición sentada reconstruida. La foto de inspección es una referencia cercana de la pared."})
  ],"La escena del salón da 5,60 × 6,63 m interiores para la crujía impresa de 6,05 × 7,00 m. La corredera se centra en el lado del jardín. Frente a la chimenea, a la derecha, el hueco del televisor actual mide "+fireplace.bayText+". La imagen se proyecta sobre el mueble bajo de roble. El proyector está junto al sofá, a unos 4,60 m de la pared. Probar la reducción digital in situ. Validar anchos interiores, luz de corredera y pasos entre comedor y estar.",{
    model:livingModel,height:2.68,
    openings:[opening("slider",livingSlider,0,2.18),opening("open",sceneLine(living,-1.83,-3.315,-.55,-3.315),0,2.07,false),
      opening("open",sceneLine(living,1.17,-3.315,1.86,-3.315),0,2.07,false)]
  });
  const porchModel = {outline:rectangle(202,109,415,207),doors:[],windows:[],gaps:[],things:[],
    wall:[line(202,109,202,207),line(415,109,415,207),line(202,207,415,207)]};
  // Place the 1.70 × 0.85 m table and all the chairs together for each of the
  // same three layouts used by the existing garden-porch 360.
  for (const layout of ["actual","lateral","madera"]) {
    const lateral=layout==="lateral", cx=lateral?-1.575:0;
    const point=(x,y)=>living(cx+(lateral?-y:x),4.94+(lateral?x:y));
    const add=(kind,x,y,w,d,label,rotation=0)=>porchModel.things.push(
      item(kind,...point(x,y),w,d,label,{layout,when:"comedor",rotation:rotation-(lateral?90:0)}));
    add("dining-table",0,0,170,85,layout==="madera"?"Mesa de madera exterior":"Mesa exterior de vidrio");
    for(const x of [-.43,.43])for(const side of [-1,1])add("chair",x,side*.65,46,54,"Silla exterior",side>0?0:180);
    if(layout!=="madera"){add("chair",-1.07,0,46,54,"Silla de cabecera",-90);add("chair",1.07,0,46,54,"Silla de cabecera",90);}
  }
  room("porche","ground",[
    camera("De la corredera al jardín",[328,199],[309,132],still("garden-porch/comedor-desde-salon.jpg",2962,"00:57,2")),
    camera("Del borde del jardín hacia el salón",[319,115],[311,175],still("garden-porch/comedor-desde-jardin.jpg",2962,"01:35,87"),{note:"La toma original se hizo desde el césped. Aquí el ojo se acerca al borde cubierto para conservar el sentido y la mesa en primer término."}),
    camera("Vista lateral de las seis plazas",[384,168],[287,165],inspection(23,115))
  ],"La fachada mide 6,05 m y el fondo útil cubierto se estima en unos 3,00 m. La medianera, la corredera y el raíl sitúan la mesa. Las tres distribuciones conservan las dimensiones del modelo del porche. La mesa de madera tiene cuatro sillas. El conjunto de vidrio tiene seis. Confirmar el fondo y la holgura detrás de los respaldos.",{
    exterior:true,height:2.67,model:porchModel,covered:true,parapetHeight:2.66,wallHeight:.85,
    edges:[edge(line(202,109,415,109),0),edge(line(202,207,415,207),2.67)],
    openings:[opening("slider",line(livingSlider[0][0],207,livingSlider[1][0],207),0,2.18,false)]
  });

  const kitchenOutline=[[-1.61,-2.465],[.21,-2.465],[.21,-1.165],[1.61,-1.165],[1.61,2.465],[-1.61,2.465]].map(p=>kitchen(...p));
  const kitchenModel = {
    outline:kitchenOutline,doors:[],gaps:[],windows:[],
    wall:kitchenOutline.map((p,i)=>[p,kitchenOutline[(i+1)%kitchenOutline.length]]),
    things:[
      kitchenItem("roller",-.545,2.369,146,7,"Estor de lino bajo el dintel de la ventana",{rotation:180,base:164.8,h:59}),
      kitchenItem("fridge",-1.27,-.973,89.7,66,"Frigorífico americano",{rotation:90,h:187}),
      kitchenItem("counter",-1.3015,.9735,61.7,298.3,"Encimera continua del frente de cocción",{
        h:91.45,frontGaps:[{x:-47.15,w:61}],cutout:{x:-.45,z:84.75,w:42.12,d:39.96}}),
      kitchenItem("oven",-1.297,.502,60.5,59,"Horno bajo la placa",{rotation:90,base:13,h:65}),
      kitchenItem("hob",-1.30,.502,58,51,"Placa de cocción",{rotation:90,base:91.5,h:1.5}),
      kitchenItem("vitrine",-1.44,-.159,71.1,34,"Altos acristalados junto al frigorífico",{rotation:90,base:148,h:92.8,frontStyle:"lift"}),
      kitchenItem("hood",-1.319,.502,62.5,48.2,"Campana telescópica sobre la placa",{rotation:90,base:160.7,h:14.3}),
      kitchenItem("upper",-1.44,.502,60.2,34,"Alto sobre la campana",{rotation:90,base:173.9,h:66.9}),
      kitchenItem("vitrine",-1.44,1.208,79.5,34,"Altos acristalados hacia el fregadero",{rotation:90,base:148,h:92.8,frontStyle:"lift"}),
      kitchenItem("upper",-1.44,1.738,25.3,34,"Terminal de los altos",{rotation:90,base:148,h:92.8}),
      kitchenItem("counter",-.4055,2.155,117.5,62,"Encimera bajo la ventana",{h:91.45,frontGaps:[{x:12.85,w:60}]}),
      kitchenItem("sink",-1.297,1.821,52,54,"Cubeta de loza del lado de la placa",{base:91.45,h:1.15}),
      kitchenItem("drainer",-.824,2.16,46,46,"Escurridor de loza hacia el lavavajillas",{base:91.6,h:1}),
      kitchenItem("tap",-1.320,2.078,8,20,"Grifo de la esquina orientado a la cubeta",{base:92.6,h:24,rotation:180}),
      kitchenItem("dishwasher",-.277,2.165,59.5,60,"Lavavajillas bajo la ventana",{rotation:180,h:87}),
      kitchenItem("laundry",1.293,1.411,61.5,62.7,"Columna de lavado",{rotation:-90,h:241}),
      kitchenItem("counter",1.315,.485,122.8,59,"Encimera fija del frente de lavado",{rotation:-90,h:91.5}),
      kitchenItem("vitrine",1.448,.485,122.8,32.4,"Vitrina y altos de lavado",{rotation:-90,base:151,h:90,frontStyle:"vertical"}),
      kitchenItem("radiator",.86,-1.105,55,12,"Radiador en el retorno del aseo")
    ]
  };
  room("cocina","ground",[
    camera("Desde el acceso hacia la ventana",kitchen(-.39,-2.26),kitchen(-.23,1.31),visit("06.15")),
    camera("De la ventana a las dos puertas interiores",kitchen(.44,2.02),kitchen(-.05,-1.30),visit("10.34")),
    camera("Frente de cocción y fregadero",kitchen(-.44,-.50),kitchen(-.48,1.99),visit("10.27"))
  ],"La cocina sigue la escena en L de 3,22 × 4,93 m útiles con el retranqueo del aseo y sus tres accesos. En el rincón, la cubeta se apoya en el brazo de la placa y el escurridor sigue la ventana hacia el lavavajillas. Enfrente se conservan la vitrina, su tramo fijo y la columna de lavado. La propuesta deja libre el paso central. Verificar los vuelos de las encimeras y la luz entre los aparatos.",{
    model:kitchenModel,height:2.60,wallHeight:2.60,
    openings:[opening("open",sceneLine(kitchen,-.64,-2.465,.03,-2.465),0,2.05,false),
      opening("open",sceneLine(kitchen,1.61,-.98,1.61,-.255),0,2.06,false),
      opening("door",sceneLine(kitchen,.49,2.465,1.19,2.465),0,2.105),
      opening("window",sceneLine(kitchen,-1.24,2.465,.15,2.465),1.13,2.18)]
  });
  room("buhardilla","attic",[
    camera("Del rellano al sofá y el televisor",[979,487],[1078,402],visit("51.40"),{pitch:-13,fov:74}),
    camera("Del ventanal al televisor",[940,414],[1089,364],visit("52.24"),{pitch:-9,fov:66}),
    camera("Del estar al equipo de música",[984,445],[1099,486],visit("51.42"),{pitch:-11,fov:70}),
    camera("De la escalera hacia la terraza",[981,488],[1005,353],{image:archive+"attic/estar-origen.jpg",source:"Fotograma de archivo · dossier, pág. 62"}),
    camera("De la terraza hacia el estar",[1016,344],[989,472],appraisal(28,27)),
    camera("Hacia el escritorio bajo cubierta",[976,551],[976,668],visit("51.13"),{eye:1.47,pitch:-15,fov:68})
  ],"La corredera, el sofá frente al mueble del estar y la desembocadura de la escalera se reconocen desde ambos extremos. En la visita del 10/12/2026 se ven los radiadores bajo las baldas del lado de la ventana y del equipo de música. Las fotos sitúan las butacas perpendiculares al sofá y el escritorio paralelo al tramo largo de la barandilla. La cubierta desciende hacia el escritorio del fondo. La entrada de luz cenital, los apoyos y el plano inferior de la cubierta se localizan por los fotogramas de las págs. 62 y 63 y la tasación, pág. 28. Se usa la cadena lateral de 3,15 m de terraza y 12,25 m interiores. En el lado opuesto, la cota total de 14,40 m no concuerda con esa suma de 15,40 m. La posición del retranqueo y las pendientes requieren medición.",{
    height:2.80,columns:[
      {at:[961,458],size:[.40,.40],shape:"round",wallHeight:.12},
      {at:[962,610],size:[.32,.36],shape:"rect",wallHeight:.12}
    ],skylight:{at:[1004,429],size:[.68,.9]},roof:{axis:"z",sections:[{at:333,height:2.28},{at:430,height:3.05},{at:525,height:2.75},{at:602,height:2.12},{at:702,height:.85}]},
    openings:[opening("slider",line(972,333,1063,333),0,2.10),
      opening("open",line(924,476,973,476),0,3.10,false),opening("open",line(973,476,973,514),0,3.10,false),
      opening("open",line(973,514,958,514),0,3.10,false),opening("open",line(958,514,958,612),0,3.10,false),
      opening("open",line(958,612,924,612),0,3.10,false)]
  });
  room("terraza-buhardilla","attic",[
    camera("Desde la corredera hacia el rincón de la manguera",[974,292],[1100,243],appraisal(28,28),{pitch:-17,eye:1.50,fov:67}),
    camera("Del lateral de la manguera hacia el sumidero",[1054,272],[966,297],inspection(12,65))
  ],"La tasación (pág. 28) sitúa la manguera junto a la fachada, mientras la inspección (pág. 12) muestra el sumidero. La corredera se centra en el frente del estar. Los faldones de las medianeras forman sendos entrantes cubiertos en los extremos. Se estiman 80 cm de vuelo y 18 cm de canto en su remate. Medir el vuelo, la altura del pretil y la posición del desagüe.",{
    exterior:true,height:.95,parapetHeight:.95,
    edges:[edge(line(921,323,1110,323),2.28)],openings:[opening("slider",line(972,323,1063,323),0,2.10,false)]
  });
  room("trastero","cellar",[
    camera("Desde el umbral hacia el banco",[130,305],[300,28],{image:modelMedia+"service/trastero-puerta.jpg",source:"Dossier · pág. 12, fotograma original"}),
    camera("Desde el interior hacia las estanterías",[335,241],[176,26],appraisal(32,38)),
    camera("Desde el fondo hacia el acceso · reconstrucción",[115,70],[134,306],inspection(15,79),{
      reconstructed:true,note:"Contracampo inferido desde el fondo. La inspección muestra el acceso visto desde el garaje. No hay fotografía de esta dirección desde el interior."})
  ],"El sótano no figura en el plano acotado. Ambas vistas interiores miran hacia el banco y las estanterías, desde distinta posición. La tercera dirección reconstruye el regreso al acceso. Los 4,00 × 3,10 m y la altura de 2,35 m son hipótesis con una baldosa de 40 cm. La posición del trastero bajo la casa y su cota respecto a la calle se desconocen.",{
    height:2.35
  });

  // These overhead components sit above the furnished footprint. Their plan
  // centres and mounting heights are estimates taken from the room views.
  const ceilingFan=(x,y,w,base,label)=>item("fan",x,y,w,w,label,{base,h:24,elevation:true});
  livingModel.things.push(ceilingFan(...living(.07,.55),122,242,"Ventilador del estar"));
  porchModel.things.push(ceilingFan(...living(-.18,4.74),115,241,"Ventilador del porche"));
  const additions={
    buhardilla:[
      item("curtain",1017.5,336,304,15,"Visillos de la corredera",{base:3,h:216,sheer:true}),
      item("pendant",1043,404,68,68,"Lámpara del estar",{base:227,h:57,elevation:true}),
      item("pendant",972,381,68,68,"Lámpara junto a la terraza",{base:212,h:54,elevation:true})],
    principal:[ceilingFan(714,276,110,229,"Ventilador del dormitorio"),
      item("art",760.4,284,94,3,"Cuadro sobre el cabecero",{artwork:"principal",rotation:90,base:110,h:100})],
    infantil:[item("roller",610,221,162,7,"Estor ocre con ribete granate",{base:185,h:33}),
      item("art",563.6,277,82,3,"Cuadro junto al cabecero",{artwork:"infantil",rotation:-90,base:117,h:75}),
      item("mini-split",649.4,258,76,20,"Unidad interior sobre la repisa",{rotation:90,base:209,h:26})],
    invitados:[ceilingFan(616,655,103,229,"Ventilador blanco del dormitorio"),
      item("art",563.6,664,65,3,"Cuadro entre las dos camas",{artwork:"invitados",rotation:-90,base:120,h:68}),
      item("curtain",607.5,699,182,13,"Cortinaje claro y galería granate sobre las lamas",{rotation:180,base:77,h:152})],
    flexible:[ceilingFan(711,560,105,229,"Ventilador del dormitorio 2"),
      item("roller",712.5,607,175,7,"Cenefa de tela estampada sobre el escritorio",{rotation:180,base:190,h:30}),
      item("art",760.4,556,76,3,"Cuadro sobre la cama",{artwork:"flexible",rotation:90,base:120,h:77})]
  };
  for (const [id,things] of Object.entries(additions)) {
    rooms[id].model={...rooms[id].model,things:[...rooms[id].model.things,...things]};
  }

  // One intermediate tread is approximated by a rectangular landing at each
  // turn. There is no measured section, so the turn geometry, 2.86 m rises
  // and count of risers are hypotheses, independent of the printed plan spans.
  const flight = (from,to,width,bottom,top,steps) => ({from,to,width,bottom,top,steps});
  const landing = (outline,height) => ({outline,height});
  const stairs = [
    {level:"ground",room:"escalera",outline:plans.escalera.outline,flights:[
      flight([224,611],[224,504],.90,0,2.16,12),
      flight([223,491],[247,491],.78,2.16,2.86,4)
    ],landings:[landing(rectangle(207,479,240,505),2.16)]},
    {level:"first",room:"pasillo",outline:rectangle(563,469,610,609),flights:[
      flight([580,608],[580,503],.87,-2.86,-.70,12),flight([579,488],[610,488],.78,-.70,0,4),
      flight([607,592],[580,592],.88,0,.53,3),flight([580,578],[580,503],.88,.53,2.30,10),
      flight([580,488],[609,488],.78,2.30,2.86,3)
    ],landings:[landing(rectangle(563,469,596,506),-.70),landing(rectangle(563,576,595,609),.53),landing(rectangle(563,469,596,505),2.30)]},
    {level:"attic",room:"buhardilla",outline:rectangle(924,476,973,612),flights:[
      flight([970,595],[941,595],.88,-2.86,-2.33,3),flight([941,580],[941,515],.88,-2.33,-.56,10),
      flight([941,495],[974,495],.80,-.56,0,3)
    ],landings:[landing(rectangle(924,579,958,612),-2.33),landing(rectangle(924,476,958,516),-.56)]}
  ];
  window.FloorSurvey={rooms,levels,position,stairs};
})();
