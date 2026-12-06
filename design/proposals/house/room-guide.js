"use strict";
// Bounds on the dimensioned drawing, measured on a proportional 1350 × 983 copy.
// They locate the studied room. Written dimensions on the sheet govern scale.
(() => {
  const guide={
    salon:[[200,208,416,436],"65-01.png"],
    "terraza-entrada":[null,"24-02.jpg"],
    porche:[[197,96,420,206],"56-01.jpg"],
    vestibulo:[[205,438,291,705],"09-01.jpg"],
    "terraza-dormitorios":[[556,134,768,207],"13-01.jpg"],
    "terraza-buhardilla":[[916,208,1116,326],"13-01.jpg"],
    aseo:[[292,437,342,480],"10-01.jpg"],
    principal:[[655,213,765,357],"58-02.jpg"],
    infantil:[[560,214,652,355],"59-02.jpg"],
    invitados:[[559,611,654,709],"60-03.jpg"],
    flexible:[[656,506,763,611],"61-02.jpg"],
    vestidor:[[655,355,763,414],"04-01.jpg"],
    "bano-suite":[[657,416,762,501],"08-01.jpg"],
    "bano-familiar":[[560,358,620,470],"10-01.jpg"],
    pasillo:[[619,356,654,609],"57-03.png"],
    escalera:[[205,479,243,613],"64-02.jpg"],
    buhardilla:[[919,327,1112,704],"62-01.jpg"],
    trastero:[null,"12-01.jpg"]
  };
  // Preset studies for rooms that offer alternative proposals.
  const floor=(shape,color)=>({floor:{shape,color,second:null}});
  const wall=(shape,color)=>({wall:{shape,color,active:true}});
  const show=(toggles)=>({toggles});
  const directions={
    salon:["Panal rosado",["Madera pintada",show({carpinteria:true})],["Paso libre",show({mesa:false,carpinteria:true})]],
    "terraza-entrada":["Carrete bicolor",["Patio despejado",show({canasta:false})],["Barro unicolor",{...show({canasta:false}),...floor("ta021","7A")}]],
    porche:["Mesa en su posición actual",["Mesa junto a la pared",{layout:"lateral"}],["Mesa de madera del dossier",{layout:"madera"}]],
    principal:["Panal arena",["Lino crudo",show({linen:true})],["Lino y lana",show({linen:true,rug:true})]],
    infantil:["Alfombra amarilla",["Panal descubierto",show({rug:false})],["Colcha de lino",show({rug:false,linen:true})]],
    invitados:["Panal continuo",["Pasillera estrecha",show({rug:true})],["Cuadrado arena",floor("cuadrado","1A")]],
    flexible:["Panal arena",["Cama con lino",show({linen:true})],["Lino y pasillera",show({linen:true,rug:true})]],
    vestidor:["Panal continuo",["Yute bajo los pies",show({rug:true})],["Suelo marfil",floor("hexagono","T2")]],
    aseo:["Pared de arcilla",["Pared marfil",wall("ta030","T2")],["Revestimiento actual",{wall:{active:false}}]],
    "bano-suite":["Pared de arcilla",["Junto a la bañera",show({alfombrilla:false})],["Pared marfil",{...show({alfombrilla:false}),...wall("ta030","T2")}]],
    "bano-familiar":["Pared de arcilla",["Panal arena",floor("hexagono","1A")],["Panal y pared marfil",{...floor("hexagono","1A"),...wall("ta030","T2")}]],
    pasillo:["Panal continuo",["Con pasillera",show({rug:true})],["Barro cálido",floor("hexagono","2B")]],
    escalera:["Panal en la escalera",["Tabicas actuales",{wall:{active:false}}],["Tabicas marfil",wall("ta030","T2")]],
    buhardilla:["Panal arena",["Estar con alfombra",show({rug:true})],["Suelo más claro",floor("hexagono","T2")]],
    "terraza-dormitorios":["Zona de tendido",["Terraza despejada",show({tendedero:false})],["Panal claro",{...show({tendedero:false}),...floor("hexagono","10B")}]],
    "terraza-buhardilla":["Zona de riego",["Terraza despejada",show({manguera:false})],["Barro rojizo",{...show({manguera:false}),...floor("ta002","7A")}]],
    trastero:["Objetos en el centro",["Centro despejado",show({bultos:false})],["Suelo marfil",{...show({bultos:false}),...floor("cuadrado","T2")}]]
  };
  // Start with the camera that shows the proposal and its usable floor together.
  const openingViews = {
    principal:1, infantil:2, invitados:2, flexible:1, pasillo:1, trastero:1,
    buhardilla:1, "bano-suite":1, "terraza-entrada":1
  };
  for(const room of window.houseRooms){
    const entry=guide[room.id];if(!entry)continue;
    room.defaultPaint??={walls:room.id==="salon"?"neutral-white":"linen-white",ceiling:"neutral-white"};
    room.paintReplacesTile=["aseo","bano-suite","bano-familiar"].includes(room.id);
    room.openingView=openingViews[room.id]??0;
    room.proposals=(directions[room.id]??[]).map(choice=>typeof choice==="string"?[choice,{}]:choice);
    room.planBox??=entry[0];room.inspiration??="design/dossier-images/current/page-"+entry[1];
    if(room.level==="Planta primera") room.level="Primera planta";
    if(room.id==="vestibulo"&&!room.pages.includes(9))room.pages=[9,...room.pages];
  }
})();
