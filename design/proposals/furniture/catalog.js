const furnitureCatalog = {
  "sharedItems": {"PT": "KT02", "GP": "KT02", "BT": "KT02", "RT": "AT05"},
  "parentRooms": {"DN": "salon", "AW": "buhardilla"},
  "rooms": [
    {
      "id": "SL",
      "title": "Salón",
      "floor": "Ground floor",
      "photo": "salon0",
      "design": "sofa",
      "brief": "The fireplace stands alone. The wall unit comes apart, its boards returning as a low table and, only if needed, a shallow console.",
      "slug": "salon",
      "es": {
        "title": "Salón",
        "brief": "La chimenea queda despejada. Al desmontar la librería, reservamos las baldas para la mesa de centro y los módulos bajos para una consola opcional."
      }
    },
    {
      "id": "DN",
      "title": "Dining room",
      "floor": "Ground floor",
      "photo": "38",
      "design": "dining",
      "brief": "Keep the family table whole. Lighten the structure underneath it and let the grain of the top lead the choice of chair finish.",
      "slug": "comedor",
      "es": {
        "title": "Comedor",
        "brief": "La mesa familiar sigue en el comedor. Conservamos el tablero entero y aligeramos la base. El color natural de la madera orientará el acabado de las sillas."
      }
    },
    {
      "id": "EN",
      "title": "Entrance hall",
      "floor": "Ground floor",
      "photo": "vestibulo0",
      "design": "09",
      "brief": "A place to sit, a place for shoes and one shallow surface for keys. Keep the path from the door to the stairs clear.",
      "slug": "vestibulo",
      "es": {
        "title": "Vestíbulo",
        "brief": "Un asiento para calzarse, un estante para los zapatos y una bandeja para las llaves. Dejamos libre el paso entre la entrada y las escaleras."
      }
    },
    {
      "id": "KT",
      "title": "Kitchen",
      "floor": "Ground floor",
      "photo": "55",
      "design": "03",
      "brief": "Keep the fitted cabinets and corner sink in place. Give the former drinks trolley a new job, with a loose tray that travels to the porch.",
      "slug": "cocina",
      "es": {
        "title": "Cocina",
        "brief": "Se mantienen los módulos de cocina y el fregadero de esquina. La antigua camarera llevará una bandeja extraíble para servir en el porche."
      }
    },
    {
      "id": "WC",
      "title": "Cloakroom",
      "floor": "Ground floor",
      "photo": "aseo1",
      "design": "10",
      "brief": "Fit removable storage to the existing vanity. The basin, pipework and radiator stay where they are.",
      "slug": "aseo",
      "es": {
        "title": "Aseo",
        "brief": "Aprovechamos el mueble del lavabo con un organizador extraíble. Se conservan el lavabo, las conexiones y el radiador."
      }
    },
    {
      "id": "PT",
      "title": "Entrance patio",
      "floor": "Ground floor",
      "photo": "76",
      "design": "13",
      "brief": "Leave the open patio clear. The indoor timber has no confirmed exterior durability. Bring out a tray when needed and store it indoors.",
      "slug": "terraza-entrada",
      "es": {
        "title": "Patio de entrada",
        "brief": "Mantenemos el patio despejado. La madera de interior aún no se ha evaluado para exteriores. La bandeja vuelve dentro después de cada uso."
      }
    },
    {
      "id": "GP",
      "title": "Garden porch",
      "floor": "Ground floor",
      "photo": "porche3",
      "design": "13",
      "brief": "Keep the glass dining table and the sliding-door track clear. Bring the kitchen tray out for meals and return it indoors.",
      "slug": "porche",
      "es": {
        "title": "Porche y jardín",
        "brief": "Conservamos la mesa de cristal y dejamos libre el raíl de la corredera. La bandeja se guarda en la cocina."
      }
    },
    {
      "id": "LD",
      "title": "Stairs & landing",
      "floor": "First floor",
      "photo": "landing",
      "design": "09",
      "brief": "Preserve the handrail and stair joinery. Keep the turn by the lamp table open.",
      "slug": "escalera",
      "es": {
        "title": "Escalera y rellano",
        "brief": "Conservamos el pasamanos y la carpintería de la escalera. La consola deja libre el giro del rellano."
      }
    },
    {
      "id": "MB",
      "title": "Main bedroom",
      "floor": "First floor",
      "photo": "principal0",
      "design": "58-02",
      "brief": "Soft flax behind the bed, light timber at the edges and a pair of low chests. Keep the route to the terrace open.",
      "slug": "principal",
      "es": {
        "title": "Dormitorio principal",
        "brief": "Lino crudo en el cabecero y dos mesillas bajas de madera. El paso hacia la terraza queda libre."
      }
    },
    {
      "id": "DR",
      "title": "Dressing room",
      "floor": "First floor",
      "photo": "vestidor2",
      "design": "04",
      "brief": "Keep the wardrobe faces and improve the parts you touch each day. A slim framed mirror and a small upholstered chair complete the room.",
      "slug": "vestidor",
      "es": {
        "title": "Vestidor",
        "brief": "Conservamos los frentes de armario. El interior se organiza con bandejas y baldas. Un espejo de marco fino y una silla completan el conjunto."
      }
    },
    {
      "id": "ES",
      "title": "En suite",
      "floor": "First floor",
      "photo": "bano-suite2",
      "design": "08",
      "brief": "Retain the fitted vanity and its curved front. Let each tray lift out independently of the plumbing.",
      "slug": "bano-suite",
      "es": {
        "title": "Baño principal",
        "brief": "Mantenemos el frente curvo del mueble. Cada bandeja debe salir sin tocar las tuberías."
      }
    },
    {
      "id": "GU",
      "title": "Guest bedroom",
      "floor": "First floor",
      "photo": "12",
      "design": "60-03",
      "brief": "Make two beds that can move separately. Give guests equal shelf space and keep clearance around the radiator.",
      "slug": "invitados",
      "es": {
        "title": "Dormitorio de invitados",
        "brief": "Dos camas independientes con el mismo espacio para dejar objetos personales y acceso libre al radiador."
      }
    },
    {
      "id": "B2",
      "title": "Bedroom 2 · study",
      "floor": "First floor",
      "photo": "26",
      "design": "61-02",
      "brief": "Keep the worktop below the window. Use the existing drawer cases and introduce a small daybed in the flexible layout.",
      "slug": "flexible",
      "es": {
        "title": "Dormitorio 2 · estudio",
        "brief": "El escritorio sigue bajo la ventana. Aprovechamos los cajones y la cama individual para poder usar la habitación como estudio y dormitorio."
      }
    },
    {
      "id": "CH",
      "title": "Child’s bedroom",
      "floor": "First floor",
      "photo": "20",
      "design": "59-02",
      "brief": "A drawing desk, open book storage and a bed for reading by day. Let the warm timber show against soft white painted fronts.",
      "slug": "infantil",
      "es": {
        "title": "Dormitorio infantil",
        "brief": "Escritorio para dibujar, estantes abiertos y diván para leer. La madera cálida destaca sobre los frentes en blanco roto."
      }
    },
    {
      "id": "BA",
      "title": "Family bathroom",
      "floor": "First floor",
      "photo": "16",
      "design": "10",
      "brief": "Keep daily things accessible and the vanity easy to clean. Check the cabinet interior before cutting an insert.",
      "slug": "bano-familiar",
      "es": {
        "title": "Baño familiar",
        "brief": "Los objetos de uso diario quedan a mano. Hay que revisar el interior del mueble antes de fabricar el organizador."
      }
    },
    {
      "id": "BT",
      "title": "Bedroom terrace",
      "floor": "First floor",
      "photo": "terraza-dormitorios3",
      "design": "13",
      "brief": "Keep the terrace door, shutters and air-conditioning equipment accessible. Use only movable indoor accessories for short visits outside.",
      "slug": "terraza-dormitorios",
      "es": {
        "title": "Terraza de dormitorios",
        "brief": "Dejamos libres la puerta, las contraventanas y el equipo de aire acondicionado. Solo sacamos los accesorios al usarlos."
      }
    },
    {
      "id": "AT",
      "title": "Attic lounge",
      "floor": "Attic",
      "photo": "5",
      "design": "62-01",
      "brief": "Open the room towards the glazing. Set books and music low under the eaves, and choose only one games-table arrangement.",
      "slug": "buhardilla",
      "es": {
        "title": "Estar de la buhardilla",
        "brief": "La zona de estar se abre al ventanal. Libros y discos se guardan bajo la pendiente. Elegiremos una sola mesa de juegos."
      }
    },
    {
      "id": "AW",
      "title": "Attic studio",
      "floor": "Attic",
      "photo": "7",
      "design": "63-03",
      "brief": "Save the longest desktop for two work positions. The short wall under the roof takes a run of quiet, pale storage.",
      "slug": "buhardilla-estudio",
      "es": {
        "title": "Estudio de la buhardilla",
        "brief": "Conservamos el tablero más largo para dos puestos de trabajo. Los muebles bajos y claros aprovechan la pendiente."
      }
    },
    {
      "id": "RT",
      "title": "Roof terrace",
      "floor": "Attic",
      "photo": "terraza-buhardilla0",
      "design": "13",
      "brief": "No permanent pieces from the interior wood stock. Leave this area open and bring a tray out from the attic for occasional use.",
      "slug": "terraza-buhardilla",
      "es": {
        "title": "Terraza superior",
        "brief": "No se prevén muebles fijos de madera reciclada aquí. La bandeja de la buhardilla puede salir de forma ocasional."
      }
    },
    {
      "id": "WS",
      "title": "Basement workshop",
      "floor": "Basement",
      "photo": "trastero1",
      "design": "12",
      "brief": "Store tools behind reused doors. Sort the last usable pieces by length and keep a repair strip for each finish.",
      "slug": "trastero",
      "es": {
        "title": "Taller del sótano",
        "brief": "Aprovechamos las puertas retiradas para guardar herramientas. Clasificamos los recortes por longitud y reservamos una tira de cada acabado para futuras reparaciones."
      }
    }
  ],
  "items": [
    {
      "id": "SL01",
      "n": "01",
      "title": "Low bridge coffee table",
      "qty": 1,
      "mode": "Build",
      "ref": "11004",
      "loc": [
        "41",
        "40"
      ],
      "src": "Wall library · widest shelves",
      "size": "156 × 64 × 40",
      "fit": "Model",
      "plan": "Match the grain of the widest shelves, then join them edge to edge to make a continuous top. Use shorter boards for two broad end supports and set the joining rail back in shadow. Keep the dining tabletop intact.",
      "finish": "Matt natural wood · eased edges",
      "add": "Concealed rail, loose tenons and slotted fixings",
      "check": "Measure the longest clear lengths between old screw holes. Dry-lay the grain and leave space around the sofa.",
      "alt1": "Use an open frame and a thinner top if the shelves are narrow.",
      "alt2": "Build two small low tables from the shorter clear spans.",
      "detail": "Borrow the two broad end supports and the long, uninterrupted front edge.",
      "room": "SL",
      "from": "Salón & dining",
      "es": {
        "title": "Mesa de centro baja",
        "src": "Librería · baldas más anchas",
        "plan": "Unir las baldas de veta similar por los cantos para formar un tablero continuo. Usar piezas más cortas para los dos costados y retranquear el travesaño. La mesa del comedor se conserva entera.",
        "finish": "Natural mate · cantos suaves",
        "add": "Travesaño oculto, espigas y fijaciones con holgura",
        "check": "Medir los tramos sanos entre taladros. Presentar las tablas en seco y comprobar el paso junto al sofá.",
        "alt1": "Usar un bastidor abierto y un tablero más fino.",
        "alt2": "Hacer dos mesas pequeñas si las tablas son cortas.",
        "detail": "La referencia muestra los dos apoyos anchos y el canto continuo."
      }
    },
    {
      "id": "SL02",
      "n": "03",
      "title": "Low sliding console",
      "qty": 1,
      "mode": "Optional",
      "ref": "9725",
      "loc": [
        "salon0",
        "40"
      ],
      "src": "Wall library · lower doors and partitions",
      "size": "180 × 36 × 38",
      "fit": "Model",
      "plan": "Build a low case on an inset plinth. Make two light sliding fronts from the lower doors. Keep the wall above clear for projection and the mantel untouched.",
      "finish": "Pale matt finish · recessed grip",
      "add": "Door guides, cable ports and a removable rear panel",
      "check": "The measured bay is 212 cm wide, leaving 16 cm per side at the model width. Check the wall, equipment, ventilation and projected image before committing.",
      "alt1": "Leave this wall bare. Reserve the boards for the attic desk.",
      "alt2": "Make just one short lamp shelf like the original dossier study.",
      "detail": "Borrow the low horizontal rhythm of the fronts. Use an inset wood base and sliding doors here.",
      "room": "SL",
      "from": "Salón & dining",
      "es": {
        "title": "Consola baja con correderas",
        "src": "Librería · frentes bajos y divisiones",
        "plan": "Montar un cuerpo bajo sobre un zócalo retranqueado. Convertir los frentes en dos correderas. Dejar libres la pared de proyección y la repisa.",
        "finish": "Madera clara mate · tirador integrado",
        "add": "Guías, pasacables y trasera desmontable",
        "check": "En los 212 cm medidos quedan 16 cm a cada lado. Probar el proyector, los cables, la ventilación y el fondo del equipo.",
        "alt1": "Dejar la pared vacía y guardar las tablas para el estudio superior.",
        "alt2": "Hacer una balda corta para una lámpara como en el dosier.",
        "detail": "Tomar la línea horizontal del frente y sustituir los pies por un zócalo oculto."
      }
    },
    {
      "id": "SL03",
      "n": "11",
      "title": "Projector side table",
      "qty": 1,
      "mode": "Optional",
      "ref": "958",
      "loc": [
        "39",
        "43"
      ],
      "src": "Stereo rack by the kitchen doorway",
      "size": "44 × 40 × —",
      "fit": "Model",
      "plan": "Make a compact stand beside the sofa from straight rack panels. Use a removable top during projection tests, then fit a cable slot at the rear.",
      "finish": "Natural wood · fine bevel",
      "add": "Cable clip, levelling feet and a removable test top",
      "check": "Prove the throw, image shift, lens height and vent clearance with the actual projector. Keep the radiator and its valves accessible.",
      "alt1": "Move the rack to the study as a printer stand and leave this corner open.",
      "alt2": "Explore the D+ unit with drawers and a sliding tray. Its 96 × 50 × 75 cm footprint needs a separate fit test.",
      "detail": "Borrow the slim square profile. The shelf height must follow the projector test.",
      "room": "SL",
      "from": "Salón & dining",
      "es": {
        "title": "Mesa para el proyector",
        "src": "Mueble del equipo de música",
        "plan": "Montar una mesa ligera al lado del sofá. Probar la altura con una tapa desmontable y abrir después la salida de cables.",
        "finish": "Acabado natural · bisel fino",
        "add": "Sujeción de cables, niveladores y tapa provisional",
        "check": "Probar distancia, desplazamiento de imagen, altura de lente y ventilación. Mantener el acceso al radiador y a sus llaves.",
        "alt1": "Usar el mueble para una impresora en el estudio.",
        "alt2": "Estudiar el mueble D+ con cajones y bandeja. Sus 96 × 50 × 75 cm requieren otra prueba.",
        "detail": "Inspirarse en el perfil cuadrado. La altura depende de la prueba de proyección."
      }
    },
    {
      "id": "DN01",
      "n": "02",
      "title": "Family dining table",
      "qty": 1,
      "mode": "Remodel",
      "ref": "921",
      "loc": [
        "38",
        "37"
      ],
      "src": "Existing dining table · complete top and base",
      "size": "—",
      "fit": "Keep actual size",
      "plan": "Keep this table for dining. Preserve the complete top and any extension mechanism. Test the natural colour underneath. Slim the silhouette with two inset, removable trestles if the base permits. Store the original base until the new one passes a six-seat trial.",
      "finish": "Low-sheen natural grain · retain patina",
      "add": "Trestle stock if needed, removable stretcher, buttons or slotted clips for wood movement",
      "check": "Record the actual top and extensions, apron height, support spacing and clear knee room. The room study used a 178 × 85 cm placeholder. Keep the present top at full size.",
      "alt1": "Keep the current base, repair the joins and refresh the finish only.",
      "alt2": "Fit four tapered legs with a shallow apron, preserving the original tabletop and any working slides.",
      "detail": "Borrow the slender support lines and end clearance. Let the actual wood colour set the tone.",
      "room": "DN",
      "from": "Salón & dining",
      "es": {
        "title": "Mesa de comedor familiar",
        "src": "Mesa actual · base y tablero completos",
        "plan": "Mantener la mesa en el comedor con todo el tablero y sus posibles extensiones. Probar el acabado por debajo. Si es viable, aligerar el conjunto con dos caballetes desmontables. Guardar la base original hasta probar seis plazas.",
        "finish": "Veta natural · poco brillo",
        "add": "Madera para caballetes si hace falta, travesaño y fijaciones que permitan el movimiento",
        "check": "Medir el tablero, las extensiones, el faldón y el paso de las piernas. Los 178 × 85 cm eran una referencia del modelo. No recortar el tablero.",
        "alt1": "Reparar las uniones y renovar solo el acabado.",
        "alt2": "Probar cuatro patas afinadas y un faldón estrecho sin alterar la tapa ni las guías.",
        "detail": "Observar los apoyos esbeltos y el hueco en los extremos. Conservar el tono que admita la madera."
      }
    },
    {
      "id": "DN02",
      "n": "07",
      "title": "Cane & linen dining chairs",
      "qty": 6,
      "mode": "Remodel",
      "ref": "11052",
      "loc": [
        "38",
        "37"
      ],
      "src": "Dining chairs · matched frames",
      "size": "—",
      "fit": "Fit to table",
      "plan": "Keep sound curved frames together. Repair the joints and lighten the fabric with oatmeal linen. Prototype one reversible cane back insert where the existing opening permits. No table parts enter the chairs.",
      "finish": "Natural cane · flax linen",
      "add": "Cane webbing, linen, padding and repair stock as required",
      "check": "Count the matching frames. Check seat height, arm clearance and six occupied positions at the retained table. Confirm whether the dressing chair belongs to this set.",
      "alt1": "Keep the wooden backs intact and use removable linen seat pads.",
      "alt2": "Make new cane-back frames only for missing places, matching the retained chairs in scale.",
      "detail": "Borrow the transparency of cane and the simple upholstered pad.",
      "room": "DN",
      "from": "Salón & dining",
      "es": {
        "title": "Sillas de rejilla y lino",
        "src": "Sillas actuales · bastidores a juego",
        "plan": "Reparar los bastidores curvos y tapizar los asientos con lino crudo. Ensayar un respaldo desmontable de rejilla si el hueco lo permite. No usar piezas de la mesa.",
        "finish": "Rejilla natural · lino crudo",
        "add": "Rejilla, tela, relleno y madera para reparaciones",
        "check": "Contar los bastidores y comprobar seis plazas ocupadas, altura y reposabrazos. Ver si la silla del vestidor pertenece al conjunto.",
        "alt1": "Conservar los respaldos y añadir fundas de lino.",
        "alt2": "Fabricar bastidores nuevos solo para las plazas que falten.",
        "detail": "La rejilla aligera el respaldo y el asiento lleva un tapizado sencillo."
      }
    },
    {
      "id": "EN01",
      "n": "05",
      "title": "Woven shoe bench",
      "qty": 1,
      "mode": "Build",
      "ref": "11124",
      "loc": [
        "43"
      ],
      "src": "Sideboard · long top",
      "size": "90 × 32 × 43",
      "fit": "Trial",
      "plan": "Save the longest clear section of the sideboard top for the seat. Fit it over a pegged timber frame with a low woven shoe shelf. A loose seat pad can lift away.",
      "finish": "Natural timber · sand linen",
      "add": "Sound frame stock, cord, pegs and a removable pad",
      "check": "Mock up the full depth at the front door. Confirm passage, any heat source, frame strength and final sitting height including the cushion.",
      "alt1": "Build a shallow entrance console with a basket underneath.",
      "alt2": "Use the top for a bench at the foot of the main bed if the hall is tight.",
      "detail": "Borrow the open frame and a single low shoe shelf. Put the weave below the solid seat.",
      "room": "EN",
      "from": "Salón & dining",
      "es": {
        "title": "Banco zapatero",
        "src": "Aparador · tapa larga",
        "plan": "Reservar la parte más larga de la tapa para el asiento. Montarla en un bastidor con espigas y añadir una balda baja de cuerda y un cojín suelto.",
        "finish": "Natural · lino arena",
        "add": "Madera resistente, cuerda, espigas y cojín",
        "check": "Probar el fondo a escala real junto a la puerta. Revisar paso, radiador, resistencia y altura con cojín.",
        "alt1": "Consola poco profunda con cesta inferior.",
        "alt2": "Banco a los pies de la cama principal.",
        "detail": "Repetir el bastidor abierto y colocar el tejido en la balda inferior."
      }
    },
    {
      "id": "EN02",
      "n": "13",
      "title": "Ventilated shoe cupboard",
      "qty": 1,
      "mode": "Optional",
      "ref": "9257",
      "loc": [
        "salon18",
        "salon16"
      ],
      "src": "Salón radiator cover · removable insert frames",
      "size": "—",
      "fit": "Fit inside wardrobe",
      "plan": "Lift out the retired cover panels and reframe them as doors for a shoe compartment inside the hall wardrobe. Leave the heating system in place.",
      "finish": "Chalk white · open weave",
      "add": "Small hinges and a removable shoe liner",
      "check": "Identify the inserts, check door clearances and keep access to the radiator completely free. Take this option only if enclosed shoe storage is needed.",
      "alt1": "Use the frames for a small dressing screen.",
      "alt2": "Make two thin picture frames from the sound rails.",
      "detail": "Borrow the scale of the small cabinets. The reused inserts provide the ventilation.",
      "room": "EN",
      "from": "Salón & dining",
      "es": {
        "title": "Frentes de zapatero",
        "src": "Cubrerradiador del salón · marcos",
        "plan": "Adaptar los marcos del antiguo cubrerradiador como puertecillas del zapatero dentro del armario. Mantener el radiador en su sitio.",
        "finish": "Blanco roto · trama abierta",
        "add": "Bisagras pequeñas y base lavable",
        "check": "Revisar materiales, giro de puertas y acceso al radiador. Valorar si basta con la balda del banco.",
        "alt1": "Biombo pequeño en el vestidor.",
        "alt2": "Dos marcos de fotos con los listones sanos.",
        "detail": "La escala de los módulos sirve de guía. Los paneles reutilizados aportan ventilación."
      }
    },
    {
      "id": "EN03",
      "n": "14",
      "title": "Key & post tray",
      "qty": 1,
      "mode": "Adapt",
      "ref": "6605",
      "loc": [
        "vestibulo0",
        "vestibulo2"
      ],
      "src": "Entry console · existing surface and spare trim",
      "size": "—",
      "fit": "Fit to ledge",
      "plan": "Make a lift-off tray with a shallow divider for letters and a cork-lined pocket for keys. It can sit on a ledge if the bench replaces a loose hall table.",
      "finish": "Clear matt finish · cork lining",
      "add": "Cork and small solid trim",
      "check": "Only the edge of this piece is visible in the photos. Check whether it is fixed or conceals a radiator. Leave the route to the stairs clear.",
      "alt1": "Add a low bag rail with a separate drip tray for umbrellas.",
      "alt2": "Move a loose console to the dressing area with a fitted accessory insert.",
      "detail": "Borrow the small footprint of a letter tray and keep a single tier.",
      "room": "EN",
      "from": "Entrance",
      "es": {
        "title": "Bandeja para llaves y correo",
        "src": "Consola de entrada · superficie y recortes",
        "plan": "Hacer una bandeja desmontable con separador para cartas y hueco de corcho para llaves. Puede ir sobre una repisa si se retira la consola.",
        "finish": "Mate · corcho",
        "add": "Corcho y listones finos",
        "check": "La foto solo muestra un extremo. Ver si está fija o cubre un radiador. Mantener el paso libre.",
        "alt1": "Barra para bolsos y bandeja para paraguas.",
        "alt2": "Llevar la consola al vestidor con un organizador.",
        "detail": "Tomar el fondo reducido de la bandeja y hacer un solo nivel."
      }
    },
    {
      "id": "EN04",
      "n": "20",
      "title": "Hall mirror & shelf",
      "qty": 1,
      "mode": "Optional",
      "ref": "11162",
      "loc": [
        "9",
        "10"
      ],
      "src": "Guest mirror and radiator ledge",
      "size": "—",
      "fit": "Keep glass size",
      "plan": "If the guest mirror and ledge are released, pair them at the entrance. Preserve the shaped ends and size the shelf for the key tray. Let this replace the loose entry console where space is limited.",
      "finish": "Light frame · softened edges",
      "add": "Wall fixings appropriate to the glass and wall",
      "check": "Measure glass, mounting points and shelf depth. Keep the guest radiator where it is. Check that the entry door cannot strike the mirror.",
      "alt1": "Keep the pair upstairs as a dressing station.",
      "alt2": "Use only the ledge as a picture rail and leave the mirror in place.",
      "detail": "Borrow the thin timber shelf and generous clear glass.",
      "room": "EN",
      "from": "Guest bedroom",
      "es": {
        "title": "Espejo y repisa de entrada",
        "src": "Espejo y repisa del dormitorio de invitados",
        "plan": "Si se liberan ambas piezas, agruparlas en la entrada. Conservar los extremos de la repisa y reservar espacio para las llaves.",
        "finish": "Marco claro · cantos redondeados",
        "add": "Fijaciones adecuadas a la pared y el peso",
        "check": "Medir cristal, anclajes y fondo. Mantener el radiador en su sitio. Comprobar el giro de la puerta.",
        "alt1": "Tocador en la planta superior.",
        "alt2": "Convertir solo la repisa en soporte para cuadros.",
        "detail": "La repisa es fina y deja libre la superficie del espejo."
      }
    },
    {
      "id": "KT01",
      "n": "12",
      "title": "Rolling tea trolley",
      "qty": 1,
      "mode": "Remodel",
      "ref": "394",
      "loc": [
        "salon16",
        "37"
      ],
      "src": "Drinks trolley · frame, rail and original castors",
      "size": "—",
      "fit": "Keep footprint",
      "plan": "Move the trolley out of the dining corner. Repair the wheels, retain the upper rail and fit the removable tray below. Park outside the working aisle.",
      "finish": "Warm wood · satin hardware",
      "add": "Replacement castors only if needed, non-slip mat",
      "check": "Check wheel fixings, tray lift and the route to the porch through the kitchen doorway. The granite breakfast top is excluded.",
      "alt1": "Add a bottle grid to the lower tier.",
      "alt2": "Turn it into a mobile drawing cart for the attic.",
      "detail": "Borrow the practical two-tier layout and retaining rail.",
      "room": "KT",
      "from": "Salón & dining",
      "es": {
        "title": "Camarera de té",
        "src": "Carrito de bebidas del comedor",
        "plan": "Reparar las ruedas y conservar la barandilla superior. Encajar la bandeja extraíble y aparcar la camarera fuera del paso.",
        "finish": "Madera cálida · herrajes satinados",
        "add": "Ruedas si hacen falta y base antideslizante",
        "check": "Probar ruedas, extracción y paso hacia el porche. El granito de la mesa de cocina no aporta madera.",
        "alt1": "Añadir botellero inferior.",
        "alt2": "Carrito de dibujo para la buhardilla.",
        "detail": "Aprovechar la distribución en dos alturas y el reborde."
      }
    },
    {
      "id": "KT02",
      "n": "37",
      "title": "Lift-out serving tray",
      "qty": 1,
      "mode": "Build",
      "ref": "6240",
      "loc": [
        "41",
        "7"
      ],
      "src": "Short strips · shelf and desktop offcuts",
      "size": "—",
      "fit": "Fit to KT01",
      "plan": "Make a narrow rim from matching strips and a light floating base. The tray travels to the patio and porch, then returns to the trolley. Count it only here.",
      "finish": "Pale wood · cork insert",
      "add": "Cork sheet, removable liner and optional small handles",
      "check": "Template the space inside the trolley rail and test finger clearance. Use only spare strips after the long boards are allocated.",
      "alt1": "Make two smaller nesting trays if the offcuts are short.",
      "alt2": "Make a lidded key box if the trolley already has a detachable tray.",
      "detail": "Borrow the low corners and simple square rim.",
      "room": "KT",
      "from": "Workshop",
      "es": {
        "title": "Bandeja de servicio",
        "src": "Recortes de baldas y tableros",
        "plan": "Hacer un borde bajo con listones a juego y una base ligera encajada. La bandeja vuelve al carro tras servir en el porche o el patio.",
        "finish": "Madera clara · corcho",
        "add": "Corcho, fondo lavable y asas opcionales",
        "check": "Hacer una plantilla del carro. Dejar sitio para los dedos y reservar primero las tablas largas.",
        "alt1": "Dos bandejas pequeñas encajables.",
        "alt2": "Caja para llaves si el carro ya lleva bandeja.",
        "detail": "Esquinas bajas y un marco cuadrado sencillo."
      }
    },
    {
      "id": "WC01",
      "n": "36",
      "title": "Cloakroom vanity insert",
      "qty": 1,
      "mode": "Adapt",
      "ref": "11107",
      "loc": [
        "aseo1",
        "46"
      ],
      "src": "Cloakroom vanity · existing cabinet",
      "size": "—",
      "fit": "Template on site",
      "plan": "Retain the doors. Fit a removable shallow box for hand towels and soap with an opening around the trap. Keep the plumbing reachable.",
      "finish": "Warm white · sealed wood",
      "add": "Sealed dividers and a removable washable liner",
      "check": "Trace the inside curve and door hinges. Check for dampness, available depth and pipe access.",
      "alt1": "Add a small lift-out caddy on one side only.",
      "alt2": "Refresh the current doors and fit a matching pull.",
      "detail": "Borrow the separate compartments and easy access to small items.",
      "room": "WC",
      "from": "Cloakroom",
      "es": {
        "title": "Organizador bajo lavabo",
        "src": "Mueble actual del aseo",
        "plan": "Conservar puertas y ajustar una caja extraíble para jabón y toallas, con un hueco para el sifón.",
        "finish": "Blanco cálido · madera sellada",
        "add": "Separadores y base lavable",
        "check": "Calcar la curva interior y las bisagras. Revisar humedad y accesos.",
        "alt1": "Cesta extraíble a un lado.",
        "alt2": "Renovar puertas y tirador.",
        "detail": "Compartimentos separados para los objetos pequeños."
      }
    },
    {
      "id": "LD01",
      "n": "15",
      "title": "Landing lamp table",
      "qty": 1,
      "mode": "Adapt",
      "ref": "970",
      "loc": [
        "landing"
      ],
      "src": "Existing shaped landing console",
      "size": "—",
      "fit": "Keep footprint",
      "plan": "Retain the slim legs and shaped top. Trace the leading curve for a fitted tray, leaving a clear pad for the lamp.",
      "finish": "Natural wood · soft wax sheen",
      "add": "Felt feet for the tray and a cable clip",
      "check": "Carry a laundry basket around the stair turn and confirm the passing space. Keep the rail unobstructed.",
      "alt1": "Use a tensioned linen sling below for books.",
      "alt2": "Move the table to a bedside and leave the landing empty.",
      "detail": "Borrow the visually light profile. Preserve the existing shaped front.",
      "room": "LD",
      "from": "Landing",
      "es": {
        "title": "Consola del rellano",
        "src": "Consola actual de tapa curva",
        "plan": "Conservar las patas finas. Copiar el perfil curvo en una bandeja ajustada y dejar una zona libre para la lámpara.",
        "finish": "Natural · brillo suave",
        "add": "Fieltros y guía de cable",
        "check": "Probar el giro con una cesta de ropa y dejar libre la barandilla.",
        "alt1": "Revistero de lino suspendido bajo la tapa.",
        "alt2": "Usarla como mesa de noche y vaciar el rellano.",
        "detail": "Mantener la ligereza y el frente curvo original."
      }
    },
    {
      "id": "MB01",
      "n": "25",
      "title": "Linen-panel headboard",
      "qty": 1,
      "mode": "Remodel",
      "ref": "9715",
      "loc": [
        "principal0",
        "2968-185"
      ],
      "src": "Main bedroom · broad headboard",
      "size": "—",
      "fit": "Measure first",
      "plan": "Keep the solid back intact and fit two linen pads with a narrow centre gap. Use the sideboard chests only if the existing side units detach. Otherwise keep them and divert MB02 to the wardrobe.",
      "finish": "Flax linen · fine timber edge",
      "add": "Two removable upholstered pads and hidden clips",
      "check": "Check the panel width against the mattress, inspect the reverse and verify which components are independent.",
      "alt1": "Separate any loose bedside cases and give them matching dark bases.",
      "alt2": "Keep the timber face visible and add a loose linen bolster.",
      "detail": "Borrow the continuous back panel and the thin horizontal line. Use separate chests from MB02.",
      "room": "MB",
      "from": "Main bedroom",
      "es": {
        "title": "Cabecero con paneles de lino",
        "src": "Cabecero ancho del dormitorio",
        "plan": "Conservar el fondo macizo. Colocar dos paneles de lino desmontables con una junta fina entre ellos. Si las mesillas no se separan, mantenerlas y pasar los cajones de MB02 al vestidor.",
        "finish": "Lino crudo · borde de madera",
        "add": "Paneles tapizados y clips ocultos",
        "check": "Medir el colchón e inspeccionar la trasera y las uniones con las mesillas.",
        "alt1": "Separar los módulos sueltos sobre bases retranqueadas.",
        "alt2": "Dejar la veta vista y añadir un cojín largo.",
        "detail": "El fondo continuo lleva una línea horizontal fina."
      }
    },
    {
      "id": "MB02",
      "n": "04",
      "title": "Twin bedside chests",
      "qty": 2,
      "mode": "Build",
      "ref": "679",
      "loc": [
        "43"
      ],
      "src": "Sideboard · four drawers and case sides",
      "size": "—",
      "fit": "Measure first",
      "plan": "Keep the four drawer boxes with their runners and pair them into two low chests. Make the cases from the sideboard sides with one finger recess on each drawer and a recessed plinth.",
      "finish": "Matt wood · inset plinth",
      "add": "Original paired runners, replacement stops and finger pulls",
      "check": "Check all four widths, runners and drawer depths against the bedsides. If the boxes differ, size each case individually. Move existing bedside units to the dressing area or use them in place of this build. If MB01 retains its original cabinets, use these drawers in the dressing room instead.",
      "alt1": "Build one white drawer pedestal for the flexible room desk, sized around the old boxes.",
      "alt2": "Use the drawer boxes inside the dressing-room wardrobe behind its existing doors.",
      "detail": "Borrow the low box shape. Stack two original drawers on each side with a shadow gap underneath.",
      "room": "MB",
      "from": "Salón & dining",
      "es": {
        "title": "Pareja de mesillas",
        "src": "Aparador · cuatro cajones y costados",
        "plan": "Conservar cajones y guías emparejados. Agrupar dos por mesilla, con costados del aparador, uñeros y zócalo remetido.",
        "finish": "Mate · zócalo oculto",
        "add": "Guías originales, topes y uñeros",
        "check": "Comprobar los cuatro anchos, fondos y huecos junto a la cama. Si se conservan las mesillas originales, destinar estos cajones al vestidor.",
        "alt1": "Una cajonera bajo el escritorio.",
        "alt2": "Cajones dentro del armario del vestidor.",
        "detail": "Tomar la forma baja y dejar una línea de sombra bajo los cajones."
      }
    },
    {
      "id": "MB03",
      "n": "26",
      "title": "Tansu drawer chest",
      "qty": 1,
      "mode": "Remodel",
      "ref": "949",
      "loc": [
        "2968-193",
        "2968-180"
      ],
      "src": "Tall drawer chest by the main bedroom terrace",
      "size": "—",
      "fit": "Measure first",
      "plan": "Give the drawer stack warm white fronts and fit a lift-out divided tray to the top drawer. Repeat one small pull shape down the front.",
      "finish": "Warm white · natural pulls",
      "add": "Loose accessory tray and wall restraint",
      "check": "Measure the inside of each drawer independently. Check wall restraint and the terrace opening. Keep drawer boxes and runners paired.",
      "alt1": "A linen chest with a label holder inside each drawer.",
      "alt2": "A jewellery and accessories cabinet with shallow lined trays for small items.",
      "detail": "Borrow the even spacing and small handles. Keep the existing number of drawers.",
      "room": "MB",
      "from": "Main bedroom",
      "es": {
        "title": "Cómoda tipo tansu",
        "src": "Cajonera junto a la terraza",
        "plan": "Conservar la torre. Pintar los frentes en blanco cálido, repetir un tirador pequeño e insertar una bandeja en el primer cajón.",
        "finish": "Blanco cálido · madera natural",
        "add": "Bandeja y anclaje a pared",
        "check": "Medir cada cajón, revisar el anclaje y dejar libre la salida a la terraza.",
        "alt1": "Cómoda para ropa blanca con etiquetas interiores.",
        "alt2": "Joyero con bandejas forradas.",
        "detail": "Repetir el ritmo regular de los tiradores."
      }
    },
    {
      "id": "MB04",
      "n": "27",
      "title": "Mirror & valet shelf",
      "qty": 1,
      "mode": "Adapt",
      "ref": "11160",
      "loc": [
        "2968-197",
        "2968-95"
      ],
      "src": "Main bedroom · mirror and ledge",
      "size": "—",
      "fit": "Measure first",
      "plan": "Keep the mirror and narrow ledge together. Fit a loose valet tray to one end, leaving the rest clear.",
      "finish": "Natural frame · shallow rim",
      "add": "Felt-lined valet tray",
      "check": "The ledge sits over the radiator. Keep air paths and access clear. Check the wall and brackets before changing the use.",
      "alt1": "Reuse the mirror alone in the dressing area if the ledge stays.",
      "alt2": "If the ledge is released, use it as a long art shelf with a slim retaining lip.",
      "detail": "Borrow the long floating line below the mirror. Keep the existing glass shape.",
      "room": "MB",
      "from": "Main bedroom",
      "es": {
        "title": "Espejo y bandeja personal",
        "src": "Espejo y repisa del dormitorio",
        "plan": "Mantener las dos piezas. Incorporar una bandeja para objetos personales en un extremo de la repisa.",
        "finish": "Natural · borde bajo",
        "add": "Bandeja forrada de fieltro",
        "check": "Mantener la ventilación y el acceso al radiador. Revisar soportes.",
        "alt1": "Trasladar el espejo al vestidor.",
        "alt2": "Usar la repisa para láminas.",
        "detail": "La repisa forma una línea continua bajo el cristal."
      }
    },
    {
      "id": "MB05",
      "n": "10",
      "title": "Oval reading table",
      "qty": 1,
      "mode": "Optional",
      "ref": "1005",
      "loc": [
        "42",
        "41"
      ],
      "src": "Salón · oval pedestal table",
      "size": "—",
      "fit": "Measure first",
      "plan": "Set the repaired pedestal table next to a reading chair only if there is space beyond the two bedsides. Otherwise keep it for the attic.",
      "finish": "Natural sheen · linen shade",
      "add": "Foot pads and new fixing only if loose",
      "check": "Check the pedestal fixing, top construction and any original tilt mechanism before altering it. Preserve the curved edge.",
      "alt1": "A small tea stand in the attic with a loose oval tray.",
      "alt2": "A low plant table with a separate waterproof saucer.",
      "detail": "Borrow the small central footprint. Keep the original oval rather than making another top.",
      "room": "MB",
      "from": "Salón & dining",
      "es": {
        "title": "Mesa ovalada de lectura",
        "src": "Mesa de pedestal del salón",
        "plan": "Revisar el pedestal. Colocar la mesa junto a una butaca solo si queda espacio después de las mesillas. Si no, reservarla para la buhardilla.",
        "finish": "Brillo suave · pantalla de lino",
        "add": "Fieltros y fijación si tiene holgura",
        "check": "Revisar patas, anclaje central y mecanismo abatible si lo hay. Preservar el borde curvo.",
        "alt1": "Mesa de té en la buhardilla.",
        "alt2": "Soporte para maceta con plato impermeable.",
        "detail": "Aprovechar el pie central y conservar la tapa oval."
      }
    },
    {
      "id": "DR01",
      "n": "08",
      "title": "Dressing mirror",
      "qty": 1,
      "mode": "Remodel",
      "ref": "947",
      "loc": [
        "43"
      ],
      "src": "Salón · sideboard mirror",
      "size": "—",
      "fit": "Measure first",
      "plan": "Remove the mirror from the salón. Keep the glass and fit a thin pale frame with a small bevel on the inside edge.",
      "finish": "Pale timber · small inner bevel",
      "add": "Backing board, hanging plates and wall fixings",
      "check": "Check the backing, frame joints and hanging points. Do not count the frame as spare timber while the mirror is usable.",
      "alt1": "A hall mirror in a warm white frame if the guest-room mirror stays upstairs.",
      "alt2": "A mirror above the attic dressing console, with the old frame painted to match the wall.",
      "detail": "Borrow the plain rectangular outline. Reduce the visual weight of the frame.",
      "room": "DR",
      "from": "Salón & dining",
      "es": {
        "title": "Espejo del vestidor",
        "src": "Espejo del aparador del salón",
        "plan": "Aprovechar el cristal con un marco de madera fina y bisel interior.",
        "finish": "Madera clara · bisel pequeño",
        "add": "Trasera, placas y anclajes",
        "check": "Revisar peso, uniones y soporte. Reservar el marco para esta pieza.",
        "alt1": "Espejo de entrada si no se usa el de invitados.",
        "alt2": "Espejo de tocador en la buhardilla.",
        "detail": "Reducir el grosor visual del rectángulo exterior."
      }
    },
    {
      "id": "DR02",
      "n": "28",
      "title": "Valet chair",
      "qty": 1,
      "mode": "Adapt",
      "ref": "975",
      "loc": [
        "vestidor2"
      ],
      "src": "Dressing room · curved wooden chair",
      "size": "—",
      "fit": "Measure first",
      "plan": "Keep the curved back and renew the seat in olive linen. Add a removable cloth pocket behind it for a belt or scarf.",
      "finish": "Olive linen · satin wood",
      "add": "Upholstery and removable cloth pocket",
      "check": "Compare the frame with the dining chairs before counting an extra chair. It may belong to that set.",
      "alt1": "A reading chair beside the oval table.",
      "alt2": "An occasional dining chair if the seat height matches the set.",
      "detail": "Borrow the wraparound shape and slim arms. Keep this chair independent only if it is spare.",
      "room": "DR",
      "from": "Dressing room",
      "es": {
        "title": "Silla de apoyo",
        "src": "Silla curva del vestidor",
        "plan": "Tapizar el asiento en lino oliva. Añadir un bolsillo de tela desmontable para cinturones o pañuelos.",
        "finish": "Lino oliva · madera satinada",
        "add": "Tela y bolsillo desmontable",
        "check": "Confirmar que no se necesita para completar las seis plazas del comedor.",
        "alt1": "Silla de lectura junto a la mesa oval.",
        "alt2": "Asiento auxiliar en el comedor.",
        "detail": "Conservar la curva del respaldo y los brazos ligeros."
      }
    },
    {
      "id": "DR03",
      "n": "29",
      "title": "Wardrobe inserts",
      "qty": 1,
      "mode": "Adapt",
      "ref": "11171",
      "loc": [
        "vestidor1",
        "vestidor3"
      ],
      "src": "Dressing room · wardrobe interiors",
      "size": "—",
      "fit": "Measure first",
      "plan": "Fit a coordinated set of lift-out trays and adjustable shoe shelves behind the existing wardrobe doors. Work one bay at a time. Do not harvest fitted frames, room doors or stair parts.",
      "finish": "Natural trays · linen lining",
      "add": "Shelf pins and removable dividers",
      "check": "Measure internal width past the open hinges. The wardrobe doors, room doors and stair components are outside the salvage supply.",
      "alt1": "A linen bay with adjustable shelves behind the same doors.",
      "alt2": "A pull-out accessories rack inside a spare bay if the hinges clear it.",
      "detail": "Borrow the divided tray layout. Keep the existing doors and rails.",
      "room": "DR",
      "from": "Dressing room",
      "unit": "set",
      "es": {
        "title": "Interiores de armario",
        "src": "Módulos del vestidor",
        "plan": "Incorporar bandejas extraíbles y zapateros regulables. Aprovechar los taladros disponibles sin retirar puertas ni bastidores fijos.",
        "finish": "Madera natural · forro de lino",
        "add": "Soportes de balda y divisores",
        "check": "Medir el paso entre bisagras abiertas. No desmontar puertas de la casa ni piezas de escalera.",
        "alt1": "Módulo de ropa blanca con baldas móviles.",
        "alt2": "Organizador extraíble de accesorios.",
        "detail": "Dividir la bandeja sin modificar las puertas."
      }
    },
    {
      "id": "ES01",
      "n": "36",
      "title": "Twin vanity trays",
      "qty": 2,
      "mode": "Adapt",
      "ref": "11107",
      "loc": [
        "bano-suite2",
        "bano-suite0"
      ],
      "src": "En suite · original vanity",
      "size": "—",
      "fit": "Measure first",
      "plan": "Make a lift-out tray for each side of the vanity. Scribe the inner ends around the pipework and retain a clear central service space.",
      "finish": "Sealed natural wood · washable base",
      "add": "Two loose liners and sealed dividers",
      "check": "Check each side for pipe access, swing and moisture. Template the internal curve and all hinges.",
      "alt1": "Refinish compatible doors in place and add matching pulls.",
      "alt2": "If replaced, reuse only dry sound fronts for shallow utility storage.",
      "detail": "Use the separated compartments as a guide. Shape each side to the existing plumbing.",
      "room": "ES",
      "from": "En suite",
      "es": {
        "title": "Bandejas del baño principal",
        "src": "Mueble original del baño",
        "plan": "Hacer una bandeja por lado, recortada alrededor de los tubos, con acceso central libre.",
        "finish": "Madera sellada · base lavable",
        "add": "Dos forros y separadores sellados",
        "check": "Comprobar giro, humedad y acceso. Calcar la curva y las bisagras.",
        "alt1": "Renovar los frentes y poner tiradores a juego.",
        "alt2": "Si se sustituyen, reservar los frentes secos para almacenaje.",
        "detail": "Ajustar los compartimentos al trazado de los tubos."
      }
    },
    {
      "id": "GU01",
      "n": "18",
      "title": "Independent twin headboards",
      "qty": 2,
      "mode": "Remodel",
      "ref": "1869",
      "loc": [
        "10",
        "12"
      ],
      "src": "Guest room · wraparound back panel",
      "size": "—",
      "fit": "Measure first",
      "plan": "Look for a joint behind the shared bedside piece. If the panels divide there, keep the curved top edges and finish the exposed ends so the beds can move independently.",
      "finish": "Soft white · natural top edge",
      "add": "Edge strips, individual brackets and optional linen pads",
      "check": "Check the window return and any sockets. Keep the board continuous if the grain runs across a single board and separation would spoil it.",
      "alt1": "Keep the full run and add two removable fabric pads.",
      "alt2": "If the beds leave, use the long panel as the back of a daybed with a separate frame.",
      "detail": "Borrow the simple uninterrupted back. Keep the existing curved top wherever possible.",
      "room": "GU",
      "from": "Guest bedroom",
      "es": {
        "title": "Cabeceros independientes",
        "src": "Cabecero corrido de las dos camas",
        "plan": "Buscar una junta detrás de la mesilla. Separar en ese punto si es viable. Conservar la curva superior y rematar los cantos nuevos.",
        "finish": "Blanco roto · canto natural",
        "add": "Remates, soportes y cojines opcionales",
        "check": "Revisar enchufes y retorno de ventana. Si hay una única tabla continua, valorar conservarla entera.",
        "alt1": "Añadir dos paneles de tela desmontables.",
        "alt2": "Respaldo de diván si se retiran las camas.",
        "detail": "Conservar la simplicidad del panel superior."
      }
    },
    {
      "id": "GU02",
      "n": "19",
      "title": "Shared bedside chest",
      "qty": 1,
      "mode": "Adapt",
      "ref": "793",
      "loc": [
        "10",
        "11"
      ],
      "src": "Guest room · shared bedside cabinet",
      "size": "—",
      "fit": "Measure first",
      "plan": "Keep one shared cabinet with a pale cap and a chalk-white body. Fit a divided insert with a charging space and a small tray for each guest.",
      "finish": "Chalk white · pale wood cap",
      "add": "Divided insert and a cable grommet",
      "check": "Measure between the beds and check whether the case has complete sides. Keep any electrical fittings accessible.",
      "alt1": "A low freestanding end table with a recessed base if the case separates.",
      "alt2": "A pull-out linen box under a future daybed if the height allows.",
      "detail": "Borrow the small footprint and single easy-to-grip pull.",
      "room": "GU",
      "from": "Guest bedroom",
      "es": {
        "title": "Mesilla compartida",
        "src": "Módulo entre las dos camas",
        "plan": "Añadir una tapa clara y dividir la bandeja entre los dos huéspedes, con espacio de carga.",
        "finish": "Cuerpo blanco · tapa natural",
        "add": "Divisor y pasacables",
        "check": "Medir entre camas, confirmar los costados y dejar accesibles los mecanismos eléctricos.",
        "alt1": "Mesita exenta sobre base remetida.",
        "alt2": "Cajón de ropa bajo un futuro diván.",
        "detail": "Tamaño reducido y tirador cómodo."
      }
    },
    {
      "id": "B201",
      "n": "21",
      "title": "Window writing desk",
      "qty": 1,
      "mode": "Remodel",
      "ref": "11145",
      "loc": [
        "26",
        "flexible1"
      ],
      "src": "Bedroom 2 · fitted desktop and towers",
      "size": "248 × 48 × —",
      "fit": "Estimate",
      "plan": "Retain the solid top in place. Test the finish underneath, keep the towers and paint just the bases if desired. Fit a loose writing slope and rear cable rail.",
      "finish": "Matt natural top · warm white bases",
      "add": "Writing slope, cable rail and adjustable bookends",
      "check": "The project estimate of 248 × 48 cm is unverified. Measure both returns, the knee space, window opening and drawer swing before committing.",
      "alt1": "A sewing desk with a fitted tool tray and removable cutting mat.",
      "alt2": "If a future layout releases it, make two independent desks using the pedestal units and new outside legs.",
      "detail": "Borrow the full-width surface under daylight and the clear central knee space.",
      "room": "B2",
      "from": "Bedroom 2",
      "es": {
        "title": "Escritorio bajo la ventana",
        "src": "Tablero y estantes del dormitorio 2",
        "plan": "Conservar la tapa maciza bajo la ventana. Probar el acabado por debajo, mantener las torres y aclarar las bases. Añadir atril y canal posterior.",
        "finish": "Natural mate · blanco cálido",
        "add": "Atril, canal y sujetalibros",
        "check": "Los 248 × 48 cm son estimados. Medir retornos, rodillas, cajones y apertura de ventana.",
        "alt1": "Mesa de costura con protector desmontable.",
        "alt2": "Dos escritorios si más adelante se libera la tapa.",
        "detail": "Una superficie continua con hueco central para las piernas."
      }
    },
    {
      "id": "B202",
      "n": "22",
      "title": "Low drawer pedestals",
      "qty": 2,
      "mode": "Optional",
      "ref": "939",
      "loc": [
        "27",
        "32"
      ],
      "src": "Bedroom 2 · original bedside drawers",
      "size": "—",
      "fit": "Measure first",
      "plan": "If the side units separate, retain the drawer boxes and make two recessed plinths. Leave the headboard free for the daybed option.",
      "finish": "Natural caps · recessed bases",
      "add": "Two plinths, retaining blocks and adjustable feet",
      "check": "Check whether the right unit shares a side with the desk. Do not borrow any part needed to support the worktop.",
      "alt1": "A single longer linen chest with the two cases side by side under one cap.",
      "alt2": "Retain the drawer cases in place if they support the worktop.",
      "detail": "Borrow the modular pair. Check that both cases are independent before moving either.",
      "room": "B2",
      "from": "Bedroom 2",
      "es": {
        "title": "Cajoneras bajas",
        "src": "Mesillas del dormitorio 2",
        "plan": "Si se separan los módulos, conservar cada caja y colocar dos bases remetidas. Reservar el cabecero para el diván.",
        "finish": "Tapas naturales · bases remetidas",
        "add": "Zócalos, topes y niveladores",
        "check": "Comprobar el apoyo derecho del escritorio. Mantener las piezas que soportan el tablero.",
        "alt1": "Un mueble de ropa blanca con tapa única.",
        "alt2": "Dejarlas en su sitio si sostienen el escritorio.",
        "detail": "El ejemplo muestra dos módulos independientes."
      }
    },
    {
      "id": "B203",
      "n": "16",
      "title": "Study chair",
      "qty": 1,
      "mode": "Adapt",
      "ref": "4603",
      "loc": [
        "55",
        "50"
      ],
      "src": "Kitchen · chair A",
      "size": "—",
      "fit": "Measure first",
      "plan": "Take the first of the two breakfast chairs to the window desk. Preserve the metal frame and repair both solid wooden grips. Adjust only after checking seated height.",
      "finish": "Flax seat · polished grips",
      "add": "Replaceable seat cover and glides",
      "check": "Check seat and arm heights, and how the wood fixes to the metal.",
      "alt1": "Keep this chair as a spare dining seat if it fits beneath the apron.",
      "alt2": "If the frames have failed, keep the curved wooden parts for drawer handles or a coat rail.",
      "detail": "Borrow the gentle back curve and low visual weight. Retain the metal structure.",
      "room": "B2",
      "from": "Kitchen",
      "es": {
        "title": "Silla de estudio",
        "src": "Primera silla de la cocina",
        "plan": "Trasladar la primera silla de la antigua barra al escritorio. Conservar el metal y reparar los apoyos macizos. Probarla sentado antes de ajustarla.",
        "finish": "Lino · apoyos pulidos",
        "add": "Funda y protectores de patas",
        "check": "Revisar altura, brazos y uniones entre madera y metal.",
        "alt1": "Asiento auxiliar del comedor si cabe bajo la mesa.",
        "alt2": "Aprovechar piezas curvas para tiradores si falla el bastidor.",
        "detail": "Tomar la curva del respaldo y el perfil ligero."
      }
    },
    {
      "id": "B204",
      "n": "22",
      "title": "Flexible daybed",
      "qty": 1,
      "mode": "Optional",
      "ref": "7836",
      "loc": [
        "27",
        "32"
      ],
      "src": "Bedroom 2 · bed frame and back panel",
      "size": "—",
      "fit": "Measure first",
      "plan": "Keep the single bed as a guest bed with removable back cushions for daytime study breaks. Retain the existing sleep support. Use only the back panel here and keep the drawer cases allocated to B202.",
      "finish": "Oatmeal linen · olive bolster",
      "add": "Washable cover, separate back cushions and retainers",
      "check": "Check the clear length along the wall, the independent bed support and the opening arcs of the wardrobe and desk drawers.",
      "alt1": "Keep the single bed with a loose reading bolster.",
      "alt2": "Keep the existing bed arrangement unchanged.",
      "detail": "Borrow the clean front rail and low side support.",
      "room": "B2",
      "from": "Bedroom 2",
      "es": {
        "title": "Diván para invitados",
        "src": "Cama y cabecero del dormitorio 2",
        "plan": "Mantener el somier y añadir cojines desmontables para usar la cama como sofá durante el día. Reservar las cajoneras para B202.",
        "finish": "Lino crudo · cojín oliva",
        "add": "Funda lavable, cojines y sujeciones",
        "check": "Comprobar longitud de pared, apoyos, armario y cajones.",
        "alt1": "Cama con un cojín corrido de lectura.",
        "alt2": "Conservar la cama como está.",
        "detail": "Faldón limpio y apoyo lateral bajo."
      }
    },
    {
      "id": "CH01",
      "n": "23",
      "title": "Drawing desk",
      "qty": 1,
      "mode": "Remodel",
      "ref": "751",
      "loc": [
        "20",
        "infantil2"
      ],
      "src": "Child’s room · existing window desk",
      "size": "—",
      "fit": "Measure first",
      "plan": "Keep the desk and shelf towers. Test a low-sheen finish on the solid top, brighten the tower frames and fit removable paper slots and a shallow pencil tray.",
      "finish": "Soft white towers · natural worktop",
      "add": "Loose paper rack, pencil tray and washable mat",
      "check": "Measure the space for knees and the shutters. Keep the window operable and check how the towers are fixed.",
      "alt1": "A study desk with an adjustable book cradle and a pinboard insert.",
      "alt2": "If the fitted unit is released, a low bookcase using the shelf bays and a section of desktop as its cap.",
      "detail": "Borrow the protected storage edge and open working area.",
      "room": "CH",
      "from": "Child’s room",
      "es": {
        "title": "Escritorio de dibujo",
        "src": "Escritorio del dormitorio infantil",
        "plan": "Conservar el tablero y las torres. Probar acabado mate, aclarar los estantes y añadir casillas para papel y bandeja de lápices.",
        "finish": "Blanco roto · tapa natural",
        "add": "Separadores, bandeja y protector lavable",
        "check": "Medir hueco de piernas y apertura de persianas. Revisar fijación de torres.",
        "alt1": "Mesa de estudio con atril regulable.",
        "alt2": "Librería baja si se desmonta el conjunto.",
        "detail": "Almacenaje a un lado y superficie central libre."
      }
    },
    {
      "id": "CH02",
      "n": "24",
      "title": "Reading daybed",
      "qty": 1,
      "mode": "Remodel",
      "ref": "7836",
      "loc": [
        "22",
        "20"
      ],
      "src": "Child’s room · curved headboard and low cabinets",
      "size": "—",
      "fit": "Measure first",
      "plan": "Use the curved panel as a backrest with a loose linen bolster. Retain the existing bed support and use the cupboards as end tables if the layout allows.",
      "finish": "Washed linen · clay piping",
      "add": "Loose bolster, removable covers and book pocket",
      "check": "Check the corner joint with the desk and the wardrobe door swing. The headboard is decorative and carries no seat load.",
      "alt1": "Keep the bed arrangement and add a clip-on book pocket.",
      "alt2": "If the bed leaves, a low toy cupboard with the curve as a raised back edge.",
      "detail": "Borrow the upholstered reading edge while preserving the existing curved board.",
      "room": "CH",
      "from": "Child’s room",
      "es": {
        "title": "Diván de lectura",
        "src": "Cabecero curvo y armarios bajos",
        "plan": "Usar la curva como respaldo con un cojín de lino. Mantener el soporte de la cama y aprovechar los armarios a los lados.",
        "finish": "Lino lavado · ribete terracota",
        "add": "Cojín, fundas y bolsillo para libros",
        "check": "Revisar unión con el escritorio y apertura de armario. El cabecero no soporta el asiento.",
        "alt1": "Añadir solo un bolsillo de lectura.",
        "alt2": "Mueble para juguetes con trasera curva.",
        "detail": "Añadir un borde tapizado sin perder la curva."
      }
    },
    {
      "id": "CH03",
      "n": "16",
      "title": "Drawing chair",
      "qty": 1,
      "mode": "Adapt",
      "ref": "556",
      "loc": [
        "55",
        "50"
      ],
      "src": "Kitchen · chair B",
      "size": "—",
      "fit": "Measure first",
      "plan": "Set the second kitchen chair at the drawing desk only if the child can sit comfortably with feet supported and arms relaxed. Keep it as a spare elsewhere if the fit is wrong.",
      "finish": "Oatmeal seat · exposed wood",
      "add": "Renewable seat pad, glides and footrest if needed",
      "check": "Test seat height, foot support, arm height and reach at the drawing desk. Check all joints before use.",
      "alt1": "Move this chair to the attic worktable if it fits.",
      "alt2": "If the frames have failed, keep the curved wooden parts for drawer handles or a coat rail.",
      "detail": "Borrow the rounded back and replaceable upholstered pad. Preserve the existing frame.",
      "room": "CH",
      "from": "Kitchen",
      "es": {
        "title": "Silla para dibujar",
        "src": "Segunda silla de la cocina",
        "plan": "Probar la segunda silla en el escritorio infantil con pies apoyados y brazos relajados. Si no se adapta, reservarla como asiento auxiliar.",
        "finish": "Tapizado crudo · madera vista",
        "add": "Cojín, fieltros y reposapiés si procede",
        "check": "Probar altura, alcance y apoyos. Revisar las uniones antes del uso.",
        "alt1": "Usarla en el estudio de la buhardilla.",
        "alt2": "Recuperar la madera para tiradores si el bastidor falla.",
        "detail": "Mantener la curva del respaldo y el asiento renovable."
      }
    },
    {
      "id": "BA01",
      "n": "36",
      "title": "Family vanity organiser",
      "qty": 1,
      "mode": "Optional",
      "ref": "11107",
      "loc": [
        "16",
        "15"
      ],
      "src": "Family bathroom · original basin cabinet",
      "size": "—",
      "fit": "Measure first",
      "plan": "Template the cabinet interior before allocating offcuts. Fit one lift-out insert if the trap and door sweep leave space. Otherwise keep the vanity unchanged.",
      "finish": "Sealed timber · washable lining",
      "add": "Removable dividers and liner",
      "check": "Check below the basin for a usable cabinet, opening clearance and signs of moisture. Avoid covering any service points.",
      "alt1": "Refinish compatible doors in place and add matching pulls.",
      "alt2": "If replaced, reuse only dry sound fronts for shallow utility storage.",
      "detail": "Borrow the shallow removable partitions. Verify there is room below this basin first.",
      "room": "BA",
      "from": "Family bathroom",
      "es": {
        "title": "Organizador del baño familiar",
        "src": "Mueble del baño familiar",
        "plan": "Calcar el interior. Si lo permiten el sifón y las puertas, incorporar una bandeja extraíble. Si no, conservar el mueble sin cambios.",
        "finish": "Madera sellada · forro lavable",
        "add": "Divisiones y forro",
        "check": "Revisar el hueco bajo el lavabo, humedad y registros.",
        "alt1": "Renovar los frentes con tiradores a juego.",
        "alt2": "Reutilizar únicamente los frentes secos si se cambian.",
        "detail": "Bandejas bajas con separadores móviles."
      }
    },
    {
      "id": "AT01",
      "n": "30",
      "title": "Low bookcase modules",
      "qty": 1,
      "mode": "Build",
      "ref": "948",
      "loc": [
        "5",
        "3"
      ],
      "src": "Attic · TV wall shelves and uprights",
      "size": "—",
      "fit": "Measure first",
      "plan": "Turn the TV wall into one set of low, braced bookcases under the slope. Record the usable shelf lengths first. The display case proposed for the studio uses separate glazed doors from the salón.",
      "finish": "Warm white bays · timber cap",
      "add": "New fitted backs and levelling feet",
      "check": "Mark each joint before dismantling. Check for common sides and leave the two radiators clear. Do not count the corner stereo run twice.",
      "alt1": "A continuous book wall with a removable shelf across the TV opening.",
      "alt2": "A display cabinet for ceramics and a separate closed games cupboard made from the lower cases.",
      "detail": "Borrow the low, long shelf line and retain several short spans for books.",
      "room": "AT",
      "from": "Attic",
      "unit": "set",
      "es": {
        "title": "Librería modular baja",
        "src": "Estantes del mueble de televisión",
        "plan": "Desmontar las torres y formar módulos bajos arriostrados bajo la pendiente. Reservar para AW02 las puertas de cristal del salón.",
        "finish": "Blanco cálido · tapa natural",
        "add": "Traseras y niveladores",
        "check": "Numerar juntas, medir tramos útiles y comprobar costados compartidos. Dejar libres los radiadores.",
        "alt1": "Librería continua con balda en el hueco de televisión.",
        "alt2": "Vitrina y armario independiente para juegos.",
        "detail": "Baldas largas visualmente, con apoyos a intervalos cortos."
      }
    },
    {
      "id": "AT02",
      "n": "31",
      "title": "Music & record cabinet",
      "qty": 1,
      "mode": "Adapt",
      "ref": "11023",
      "loc": [
        "6",
        "4"
      ],
      "src": "Attic · stereo run under the slope",
      "size": "—",
      "fit": "Measure first",
      "plan": "Keep the low run under the slope with flush warm white fronts, following dossier page 11. Fit removable upright dividers in the tallest bays and a lift-out tray for cables.",
      "finish": "Warm white doors · natural dividers",
      "add": "Vertical slots and cable tray",
      "check": "Test the largest record sleeve upright with the doors shut. If too shallow, keep equipment and smaller media here. Confirm where the corner breaks.",
      "alt1": "A row of shallow seasonal storage cupboards with numbered boxes.",
      "alt2": "If the cases detach, a window-height studio credenza on a recessed plinth.",
      "detail": "Borrow the vertical record bays and ventilated rear. Retain the existing sloped-wall run.",
      "room": "AT",
      "from": "Attic",
      "es": {
        "title": "Mueble para música y vinilos",
        "src": "Módulos bajos bajo la pendiente",
        "plan": "Mantener los módulos. Colocar frentes lisos y separadores verticales en los huecos de mayor altura. Añadir bandeja para cables.",
        "finish": "Puertas blancas · divisores naturales",
        "add": "Separadores y pasacables",
        "check": "Probar el disco más grande con la puerta cerrada. Localizar la unión de esquina.",
        "alt1": "Almacenaje de temporada con cajas numeradas.",
        "alt2": "Aparador bajo si los módulos se separan.",
        "detail": "Compartimentos verticales y trasera ventilada."
      }
    },
    {
      "id": "AT03",
      "n": "35",
      "title": "Pair of reading chairs",
      "qty": 2,
      "mode": "Remodel",
      "ref": "926",
      "loc": [
        "6",
        "buhardilla1"
      ],
      "src": "Attic · striped armchairs",
      "size": "—",
      "fit": "Measure first",
      "plan": "Repair the original arm joints and renew both seats in the same sand-coloured linen. Keep the curved backs and exposed legs, and add a loose olive cushion to each chair.",
      "finish": "Sand linen · olive cushions",
      "add": "Upholstery, webbing and replacement padding as needed",
      "check": "Photograph the frames together and test the arm clearance. Preserve the existing upholstery as a pattern.",
      "alt1": "Keep the stripes and renew only the seat interiors.",
      "alt2": "Use one chair at a writing desk and the other in a guest room if heights allow.",
      "detail": "Borrow the exposed wooden arms and lightly upholstered seat.",
      "room": "AT",
      "from": "Attic",
      "es": {
        "title": "Butacas de lectura",
        "src": "Butacas de rayas",
        "plan": "Reparar los brazos y tapizar ambas en lino arena. Conservar respaldos curvos y patas vistas. Añadir cojines oliva.",
        "finish": "Lino arena · cojines oliva",
        "add": "Cinchas, tejido y relleno según estado",
        "check": "Comparar los bastidores y probar el paso. Guardar el tejido como patrón.",
        "alt1": "Conservar las rayas y renovar solo el relleno.",
        "alt2": "Una butaca de escritorio y otra para invitados.",
        "detail": "Brazos vistos y tapizado de poco espesor."
      }
    },
    {
      "id": "AT04",
      "n": "33",
      "title": "Sofa console",
      "qty": 1,
      "mode": "Adapt",
      "ref": "970",
      "loc": [
        "5",
        "3"
      ],
      "src": "Glass table behind the attic sofa",
      "size": "—",
      "fit": "Measure first",
      "plan": "Keep the thin rails and glass. Add a lightweight removable lower shelf on new supports between the legs for books and remotes.",
      "finish": "Natural rails · clear glass",
      "add": "A slim removable shelf and supports",
      "check": "Check for existing lower rails, the glass rebate and stability. Preserve the slim proportions. This frame is unsuitable for seating.",
      "alt1": "A narrow display table for a rotating collection under the glass.",
      "alt2": "A dressing console with a fitted wood insert in place of the glass.",
      "detail": "Borrow the long, shallow silhouette. Keep the original glazing.",
      "room": "AT",
      "from": "Attic",
      "es": {
        "title": "Consola tras el sofá",
        "src": "Mesa de cristal de la buhardilla",
        "plan": "Conservar cristal y travesaños finos. Añadir una balda inferior ligera desmontable para libros y mandos.",
        "finish": "Madera natural · cristal",
        "add": "Balda y soportes",
        "check": "Revisar estabilidad, galce y travesaños inferiores. No utilizar como banco.",
        "alt1": "Vitrina horizontal bajo el cristal.",
        "alt2": "Tocador con tablero extraíble.",
        "detail": "Perfil alargado y de poco fondo."
      }
    },
    {
      "id": "AT05",
      "n": "34",
      "title": "Tea & games tables",
      "qty": 2,
      "mode": "Adapt",
      "ref": "9149",
      "loc": [
        "5",
        "4"
      ],
      "src": "Attic · existing centre and side tables",
      "size": "—",
      "fit": "Measure first",
      "plan": "Make a loose game board for the centre table and a lift-off tray for the small one. Let each sit on its own timber rails. Carry the smaller tray to the roof terrace and bring it back indoors.",
      "finish": "Pale rims · clear glass",
      "add": "Game board, loose tray and soft buffers",
      "check": "Check each glass support and whether a tray would bear on the rails. Make a paper template before ordering any insert.",
      "alt1": "Keep both glazed and fit shallow display trays underneath.",
      "alt2": "Use the square table as a bedside stand and the larger one as a low drawing table with a replaceable top.",
      "detail": "Borrow the two complementary sizes. Keep the rectangular and square profiles from the attic.",
      "room": "AT",
      "from": "Attic",
      "es": {
        "title": "Mesas de té y juegos",
        "src": "Mesa central y auxiliar cuadrada",
        "plan": "Encajar un tablero de juego en la grande y una bandeja en la pequeña. Apoyarlos en los bastidores. Guardar la bandeja dentro tras usarla en la terraza.",
        "finish": "Bordes claros · cristal",
        "add": "Tablero, bandeja y topes blandos",
        "check": "Comprobar apoyos y hacer plantillas antes de cortar.",
        "alt1": "Mantener ambos cristales y exponer piezas debajo.",
        "alt2": "Mesilla y mesa de dibujo con tapa sustituible.",
        "detail": "Dos tamaños complementarios con las formas originales."
      }
    },
    {
      "id": "AT06",
      "n": "09",
      "title": "Alternative chess table",
      "qty": 1,
      "mode": "Optional",
      "ref": "11154",
      "loc": [
        "41",
        "35"
      ],
      "src": "Salón · glass coffee table",
      "size": "—",
      "fit": "Measure first",
      "plan": "Choose this instead of the large games table in AT05. Retire the glass coffee table from the salón, retain its frame and make a reversible board. If AT05 stays, use the frame elsewhere or pass it on.",
      "finish": "Satin wood · contrasting squares",
      "add": "Reversible insert and felt backing",
      "check": "Measure the glass rebate and diagonals. Support any insert on the frame and keep the original glass for a reversible change.",
      "alt1": "A display table with a textile panel beneath the glass.",
      "alt2": "Two small trays made with sound frame rails if the joints are beyond repair.",
      "detail": "Borrow the wooden chessboard detail. Fit it inside the old table rim.",
      "room": "AT",
      "from": "Salón & dining",
      "es": {
        "title": "Mesa alternativa de ajedrez",
        "src": "Mesa de cristal del salón",
        "plan": "Elegir esta mesa en lugar de la grande de AT05. Conservar el bastidor y ajustar un tablero reversible al hueco. Si se elige AT05, buscar otro uso para este bastidor.",
        "finish": "Satinado · casillas a contraste",
        "add": "Tablero reversible y fieltro",
        "check": "Medir diagonales y galce. Apoyar la tapa en el marco y guardar el cristal.",
        "alt1": "Mesa expositora con un tejido bajo el cristal.",
        "alt2": "Dos bandejas si el bastidor no admite reparación.",
        "detail": "Adaptar el dibujo del ajedrez al marco disponible."
      }
    },
    {
      "id": "AW01",
      "n": "32",
      "title": "Two-person project desk",
      "qty": 1,
      "mode": "Remodel",
      "ref": "994",
      "loc": [
        "7",
        "buhardilla2"
      ],
      "src": "Attic · long desk and drawers",
      "size": "—",
      "fit": "Measure first",
      "plan": "Preserve the full desktop length. Check seated headroom in both positions. Move a removable pedestal to the middle if possible. Keep a continuous rear rail and a lift-out cable trough.",
      "finish": "Matt natural surface · pale bases",
      "add": "Shared drawer unit, cable trough and support rail if needed",
      "check": "Check the seams, underside support and seated headroom at both ends of the slope. A change of support may require a new rail.",
      "alt1": "A long sewing table with a roll holder and a storage end.",
      "alt2": "A freestanding writing desk and a low printer cabinet if the top already separates.",
      "detail": "Borrow the uninterrupted long surface and shared service area.",
      "room": "AW",
      "from": "Attic",
      "es": {
        "title": "Escritorio para dos",
        "src": "Tablero largo y cajonera",
        "plan": "Conservar la longitud y comprobar la altura sentados. Centrar una cajonera desmontable si cabe. Mantener un travesaño posterior y un canal extraíble.",
        "finish": "Natural mate · bases claras",
        "add": "Cajonera, canal y refuerzo si hace falta",
        "check": "Revisar uniones, apoyo y altura de techo en ambos puestos.",
        "alt1": "Mesa de costura con soporte de rollo.",
        "alt2": "Escritorio independiente y mueble de impresora si ya hay una junta.",
        "detail": "Superficie larga con instalaciones compartidas."
      }
    },
    {
      "id": "AW02",
      "n": "06",
      "title": "Glazed display cabinet",
      "qty": 1,
      "mode": "Build",
      "ref": "6928",
      "loc": [
        "41",
        "40"
      ],
      "src": "Salón library · glass doors and rails",
      "size": "—",
      "fit": "Measure first",
      "plan": "Set the glazing from the old library into a slim frame painted warm white. Make the glazed box just deep enough for one row of ceramics. Save straight frame rails and retire the ornamental crown.",
      "finish": "Warm white · clear glass",
      "add": "Glass retainers, hanging rail and new backing",
      "check": "Use the existing pane sizes. Have a glazier check edges, glass type and mounting. Reserve sound rails only once. Keep the old crown and decorative trim out of the living room. Check wall fixing points above the studio desk.",
      "alt1": "Use the old doors as a pair on a basement tool cupboard with pale painted frames.",
      "alt2": "If the glass cannot be reused, have it removed and use the straight solid frame rails for a pair of small linen-fronted cabinet doors.",
      "detail": "Borrow the shallow glass-fronted box. Size it to the original panes.",
      "room": "AW",
      "from": "Salón & dining",
      "es": {
        "title": "Vitrina poco profunda",
        "src": "Puertas acristaladas de la librería del salón",
        "plan": "Encajar los cristales en un marco fino de color blanco cálido. Dar fondo para una fila de cerámica. Guardar los listones rectos y retirar la cornisa.",
        "finish": "Blanco cálido · cristal",
        "add": "Junquillos, colgador y trasera",
        "check": "Revisar medidas, cantos y tipo de vidrio con un cristalero. Comprobar el anclaje a la pared.",
        "alt1": "Puertas para un armario de herramientas.",
        "alt2": "Puertas de lino con los listones sanos si se descarta el vidrio.",
        "detail": "Usar una caja de poco fondo ajustada a las lunas originales."
      }
    },
    {
      "id": "WS01",
      "n": "17",
      "title": "Tool cupboard",
      "qty": 1,
      "mode": "Optional",
      "ref": "11042",
      "loc": [
        "53",
        "58",
        "50"
      ],
      "src": "Kitchen · doors only if replaced",
      "size": "—",
      "fit": "Measure first",
      "plan": "Keep the fitted cabinet boxes in the kitchen. If the old fronts come off, build basement storage around matched door widths and reuse the hinge cups.",
      "finish": "Warm white · original hinge cups",
      "add": "Matched hinges, cabinet backs and tool clips",
      "check": "Check hinges, flatness and swelling. Pair usable doors only after the kitchen decision. Keep louvred service doors in place.",
      "alt1": "A dry pantry cupboard with the glazed fronts above solid doors.",
      "alt2": "If the existing fronts can take the chosen finish, refinish them in place and skip this build.",
      "detail": "Borrow the use of the door interiors for light tools. Retain all fitted kitchen boxes.",
      "room": "WS",
      "from": "Kitchen",
      "es": {
        "title": "Armario de herramientas",
        "src": "Puertas de cocina si se sustituyen",
        "plan": "Mantener los cuerpos de cocina. Solo si se retiran los frentes, montar almacenaje en el sótano según los pares de puertas disponibles.",
        "finish": "Blanco cálido · herrajes recuperados",
        "add": "Bisagras, traseras y pinzas",
        "check": "Comprobar planeidad, bisagras y humedad. Mantener las puertas de lamas en su sitio.",
        "alt1": "Despensa con puertas de cristal en la parte alta.",
        "alt2": "Renovar los frentes en cocina y omitir este proyecto.",
        "detail": "Aprovechar el interior de las puertas para herramientas ligeras."
      }
    },
    {
      "id": "WS02",
      "n": "37",
      "title": "Pulls & repair stock",
      "qty": 1,
      "mode": "Build",
      "ref": "9080",
      "loc": [
        "41",
        "7"
      ],
      "src": "Short solid offcuts after all main cuts",
      "size": "—",
      "fit": "Measure first",
      "plan": "Keep one repair strip for each finish. Sort the other offcuts after the tray rims have been allocated. Make one sample pull and use it for the selected wardrobe, chest and vanity fronts.",
      "finish": "One rounded profile · sample first",
      "add": "A simple jig and a small stock box",
      "check": "Allocate the large projects and reserve the tray rims first. Keep a repair strip for each finish. Order any missing hardware and furniture-grade wood after the trial piece.",
      "alt1": "Make matching bookends and small dividers from the remaining stock.",
      "alt2": "Keep the offcuts labelled for future repairs.",
      "detail": "Borrow the gentle curves and deliberate spacing. This is a batch of small parts.",
      "room": "WS",
      "from": "Workshop",
      "unit": "set",
      "es": {
        "title": "Tiradores y recambios",
        "src": "Listones cortos sobrantes",
        "plan": "Guardar una tira de cada acabado. Reservar los bordes de las bandejas y hacer un tirador de prueba para cómoda, armario y baños.",
        "finish": "Perfil redondeado · muestra previa",
        "add": "Plantilla y caja para recortes",
        "check": "Asignar primero los proyectos grandes. Pedir herrajes y madera adicional tras probar la muestra.",
        "alt1": "Sujetalibros y separadores.",
        "alt2": "Guardar los recortes etiquetados para reparaciones.",
        "detail": "Curvas suaves y separaciones regulares para los tiradores."
      }
    }
  ],
  "photos": {
    "p1005": {
      "title": "Benchmark · Ovo Pedestal Side Table",
      "url": "https://benchmarkfurniture.com/product/ovo-pedestal-side-table/",
      "kind": "ref",
      "src": "images/p1005.webp"
    },
    "p11004": {
      "title": "Bespoke Rustic Oak · Rustic Oak Modern Coffee Table",
      "url": "https://www.bespokerusticoak.co.uk/product/rustic-oak-modern-coffee-table",
      "kind": "ref",
      "src": "images/p11004.webp"
    },
    "p11023": {
      "title": "Chronology · Solid Wood Record Cabinet: Vinyl Storage TV Stand",
      "url": "https://chronologystore.co.uk/products/solid-wood-record-cabinet-vinyl-storage-tv-stand",
      "kind": "ref",
      "src": "images/p11023.webp"
    },
    "p11042": {
      "title": "Woodcraft · Custom Hand Tool Cabinet",
      "url": "https://www.woodcraft.com/blogs/cabinetry-furniture-making/custom-hand-tool-cabinet",
      "kind": "ref",
      "src": "images/p11042.webp"
    },
    "p11052": {
      "title": "Vilmupa · Oak Dining Chair with Rattan Cane Back and Linen Seat",
      "url": "https://www.vilmupa.com/catalogo/en/classic-dining-chairs/5149-oak-dining-chair-rattan-cane-back-linen-seat.html",
      "kind": "ref",
      "src": "images/p11052.webp"
    },
    "p11107": {
      "title": "Baulane · Vanity Unit Drawer Organisers",
      "url": "https://baulane.com/collections/vanity-unit-drawer-organisers",
      "kind": "ref",
      "src": "images/p11107.webp"
    },
    "p11124": {
      "title": "Woodartdeal · Woven shoe bench",
      "url": "https://woodartdeal.com/collections/wdjy/products/solid-wood-entryway-shoe-bench-with-handwoven-seat",
      "kind": "ref",
      "src": "images/p11124.webp"
    },
    "p11145": {
      "title": "Just Building · Fitted oak desk & drawer storage",
      "url": "https://www.just-building.com/projects/fitted-oak-desk-storage",
      "kind": "ref",
      "src": "images/p11145.webp"
    },
    "p11154": {
      "title": "Design & Refine · Chess Board with Storage Drawer (Walnut/White Oak) — Design & Refine Woodworks",
      "url": "https://www.designrefineww.com/shop/p/chess-board-with-storage-drawer-walnut-white-oak",
      "kind": "ref",
      "src": "images/p11154.webp"
    },
    "p11160": {
      "title": "weld & co · Oak 01 Wall Mirror",
      "url": "https://weldco.de/en/produkt/oak-01-wall-mirror/",
      "kind": "ref",
      "src": "images/p11160.webp"
    },
    "p11162": {
      "title": "Really Well Made · Mirror with a Shelf by Moebe",
      "url": "https://reallywellmade.co.uk/products/mirror-with-a-shelf",
      "kind": "ref",
      "src": "images/p11162.webp"
    },
    "p11171": {
      "title": "IKEA · KOMPLEMENT pull-out tray with insert, white stained oak effect, 100x58 cm  - IKEA UK",
      "url": "https://www.ikea.com/gb/en/p/komplement-pull-out-tray-with-insert-white-stained-oak-effect-s69249480/",
      "kind": "ref",
      "src": "images/p11171.webp"
    },
    "p1869": {
      "title": "Hardwood Artisans · Plain Headboard",
      "url": "https://hardwoodartisans.com/products/platform-pedestal-bed-headboard",
      "kind": "ref",
      "src": "images/p1869.webp"
    },
    "p394": {
      "title": "Atkin & Thyme · Rondo Drinks Trolley",
      "url": "https://www.atkinandthyme.co.uk/products/rondo-drinks-trolley",
      "kind": "ref",
      "src": "images/p394.webp"
    },
    "p4603": {
      "title": "Laura James · Faye Pale Oak Wooden Woven Chairs - Set of 2",
      "url": "https://www.laura-james.co.uk/products/wooden-woven-chair-set-of-2-oak",
      "kind": "ref",
      "src": "images/p4603.webp"
    },
    "p556": {
      "title": "Atkin & Thyme · Cora Oak Armless Dining Chair In Neutral Bouclé",
      "url": "https://www.atkinandthyme.co.uk/products/cora-oak-armless-dining-chair-in-neutral-boucl",
      "kind": "ref",
      "src": "images/p556.webp"
    },
    "p6240": {
      "title": "MUJI · Wooden Square Tray",
      "url": "https://www.muji.us/products/wooden-square-tray-mdka0s",
      "kind": "ref",
      "src": "images/p6240.webp"
    },
    "p6605": {
      "title": "MUJI · Wooden Letter Tray",
      "url": "https://www.muji.us/products/wooden-letter-tray",
      "kind": "ref",
      "src": "images/p6605.webp"
    },
    "p679": {
      "title": "Avocado · Malibu Wood Nightstand",
      "url": "https://www.avocadogreenmattress.com/products/malibu-wood-nightstand",
      "kind": "ref",
      "src": "images/p679.webp"
    },
    "p6928": {
      "title": "MUJI · Wooden Display Case with Sliding Doors",
      "url": "https://www.muji.us/products/wooden-display-case-with-sliding-doors",
      "kind": "ref",
      "src": "images/p6928.webp"
    },
    "p751": {
      "title": "Avocado · Mid-Century Modern Desk",
      "url": "https://www.avocadogreenmattress.com/products/mid-century-modern-desk",
      "kind": "ref",
      "src": "images/p751.webp"
    },
    "p7836": {
      "title": "Urban Natural · River Twin Bed",
      "url": "https://www.urbannatural.com/products/river-twin-bed",
      "kind": "ref",
      "src": "images/p7836.webp"
    },
    "p793": {
      "title": "Avocado · Kids Nightstand",
      "url": "https://www.avocadogreenmattress.com/products/kids-nightstand",
      "kind": "ref",
      "src": "images/p793.webp"
    },
    "p9080": {
      "title": "Woodendot · Kesito Desk Organizer",
      "url": "https://woodendot.com/products/kesito-desk-organizer-oak",
      "kind": "ref",
      "src": "images/p9080.webp"
    },
    "p9149": {
      "title": "Woodendot · Batea M+S Coffee Table & Side Table Set",
      "url": "https://woodendot.com/products/batea-m-s-table-set-oak-white",
      "kind": "ref",
      "src": "images/p9149.webp"
    },
    "p921": {
      "title": "Benchmark · Victoria Dining Table",
      "url": "https://benchmarkfurniture.com/product/victoria-dining-table/",
      "kind": "ref",
      "src": "images/p921.webp"
    },
    "p9257": {
      "title": "Woodendot · Cloe Oak Hallway Storage Unit with Wooden Doors",
      "url": "https://woodendot.com/products/cloe-oak-low-sideboard-with-wood-doors",
      "kind": "ref",
      "src": "images/p9257.webp"
    },
    "p926": {
      "title": "Benchmark · U430 Armchair",
      "url": "https://benchmarkfurniture.com/product/u430-armchair/",
      "kind": "ref",
      "src": "images/p926.webp"
    },
    "p939": {
      "title": "Benchmark · Honor Bedside Tables",
      "url": "https://benchmarkfurniture.com/product/honor-bedside-tables/",
      "kind": "ref",
      "src": "images/p939.webp"
    },
    "p947": {
      "title": "Benchmark · Wide Framed Mirror",
      "url": "https://benchmarkfurniture.com/product/wide-framed-mirror/",
      "kind": "ref",
      "src": "images/p947.webp"
    },
    "p948": {
      "title": "Benchmark · Ovo Low Shelving",
      "url": "https://benchmarkfurniture.com/product/ovo-low-shelving/",
      "kind": "ref",
      "src": "images/p948.webp"
    },
    "p949": {
      "title": "Benchmark · Honor Six Drawer",
      "url": "https://benchmarkfurniture.com/product/honor-six-drawer/",
      "kind": "ref",
      "src": "images/p949.webp"
    },
    "p958": {
      "title": "Benchmark · Stiletto Side Table",
      "url": "https://benchmarkfurniture.com/product/stiletto-side-table/",
      "kind": "ref",
      "src": "images/p958.webp"
    },
    "p970": {
      "title": "Benchmark · Stiletto Console Table",
      "url": "https://benchmarkfurniture.com/product/stiletto-console-table/",
      "kind": "ref",
      "src": "images/p970.webp"
    },
    "p9715": {
      "title": "Woodendot · Stoa Made-to-Measure Headboard with Floating Bedside Tables",
      "url": "https://woodendot.com/products/stoa-wood-headboard-floating-bedside-tables-natural-oak-180-cm-bed",
      "kind": "ref",
      "src": "images/p9715.webp"
    },
    "p9725": {
      "title": "Woodendot · Pau Made-to-Measure TV Unit",
      "url": "https://woodendot.com/products/pau-four-door-tv-stand-natural-oak",
      "kind": "ref",
      "src": "images/p9725.webp"
    },
    "p975": {
      "title": "Benchmark · Ovo Armchair",
      "url": "https://benchmarkfurniture.com/product/ovo-armchair/",
      "kind": "ref",
      "src": "images/p975.webp"
    },
    "p994": {
      "title": "Benchmark · Victoria Workbench",
      "url": "https://benchmarkfurniture.com/product/victoria-workbench/",
      "kind": "ref",
      "src": "images/p994.webp"
    },
    "10": {
      "title": "Villa 21 · 10 Dec · photo 10",
      "kind": "house",
      "original": "site/photos/visit-2026-12-10/web/2026-12-10%2013.50.33.webp",
      "src": "images/10.webp"
    },
    "11": {
      "title": "Villa 21 · 10 Dec · photo 11",
      "kind": "house",
      "original": "site/photos/visit-2026-12-10/web/2026-12-10%2013.50.26.webp",
      "src": "images/11.webp"
    },
    "12": {
      "title": "Villa 21 · 10 Dec · photo 12",
      "kind": "house",
      "original": "site/photos/visit-2026-12-10/web/2026-12-10%2013.50.23.webp",
      "src": "images/12.webp"
    },
    "15": {
      "title": "Villa 21 · 10 Dec · photo 15",
      "kind": "house",
      "original": "site/photos/visit-2026-12-10/web/2026-12-10%2013.49.34.webp",
      "src": "images/15.webp"
    },
    "16": {
      "title": "Villa 21 · 10 Dec · photo 16",
      "kind": "house",
      "original": "site/photos/visit-2026-12-10/web/2026-12-10%2013.49.32.webp",
      "src": "images/16.webp"
    },
    "20": {
      "title": "Villa 21 · 10 Dec · photo 20",
      "kind": "house",
      "original": "site/photos/visit-2026-12-10/web/2026-12-10%2013.46.45.webp",
      "src": "images/20.webp"
    },
    "22": {
      "title": "Villa 21 · 10 Dec · photo 22",
      "kind": "house",
      "original": "site/photos/visit-2026-12-10/web/2026-12-10%2013.46.37.webp",
      "src": "images/22.webp"
    },
    "26": {
      "title": "Villa 21 · 10 Dec · photo 26",
      "kind": "house",
      "original": "site/photos/visit-2026-12-10/web/2026-12-10%2013.44.37.webp",
      "src": "images/26.webp"
    },
    "27": {
      "title": "Villa 21 · 10 Dec · photo 27",
      "kind": "house",
      "original": "site/photos/visit-2026-12-10/web/2026-12-10%2013.44.34.webp",
      "src": "images/27.webp"
    },
    "2968-180": {
      "title": "Villa 21 · IMG_2968 at 3:00",
      "kind": "house",
      "original": "site/walkthroughs/IMG_2968.mp4",
      "src": "images/2968-180.webp"
    },
    "2968-185": {
      "title": "Villa 21 · IMG_2968 at 3:05",
      "kind": "house",
      "original": "site/walkthroughs/IMG_2968.mp4",
      "src": "images/2968-185.webp"
    },
    "2968-193": {
      "title": "Villa 21 · IMG_2968 at 3:13",
      "kind": "house",
      "original": "site/walkthroughs/IMG_2968.mp4",
      "src": "images/2968-193.webp"
    },
    "2968-197": {
      "title": "Villa 21 · IMG_2968 at 3:17",
      "kind": "house",
      "original": "site/walkthroughs/IMG_2968.mp4",
      "src": "images/2968-197.webp"
    },
    "2968-95": {
      "title": "Villa 21 · IMG_2968 at 1:35",
      "kind": "house",
      "original": "site/walkthroughs/IMG_2968.mp4",
      "src": "images/2968-95.webp"
    },
    "3": {
      "title": "Villa 21 · 10 Dec · photo 3",
      "kind": "house",
      "original": "site/photos/visit-2026-12-10/web/2026-12-10%2013.52.24.webp",
      "src": "images/3.webp"
    },
    "32": {
      "title": "Villa 21 · 10 Dec · photo 32",
      "kind": "house",
      "original": "site/photos/visit-2026-12-10/web/2026-12-10%2013.44.19.webp",
      "src": "images/32.webp"
    },
    "35": {
      "title": "Villa 21 · 10 Dec · photo 35",
      "kind": "house",
      "original": "site/photos/visit-2026-12-10/web/2026-12-10%2013.15.16.webp",
      "src": "images/35.webp"
    },
    "37": {
      "title": "Villa 21 · 10 Dec · photo 37",
      "kind": "house",
      "original": "site/photos/visit-2026-12-10/web/2026-12-10%2013.15.12.webp",
      "src": "images/37.webp"
    },
    "38": {
      "title": "Villa 21 · 10 Dec · photo 38",
      "kind": "house",
      "original": "site/photos/visit-2026-12-10/web/2026-12-10%2013.15.11.webp",
      "src": "images/38.webp"
    },
    "39": {
      "title": "Villa 21 · 10 Dec · photo 39",
      "kind": "house",
      "original": "site/photos/visit-2026-12-10/web/2026-12-10%2013.14.56.webp",
      "src": "images/39.webp"
    },
    "4": {
      "title": "Villa 21 · 10 Dec · photo 4",
      "kind": "house",
      "original": "site/photos/visit-2026-12-10/web/2026-12-10%2013.51.42.webp",
      "src": "images/4.webp"
    },
    "40": {
      "title": "Villa 21 · 10 Dec · photo 40",
      "kind": "house",
      "original": "site/photos/visit-2026-12-10/web/2026-12-10%2013.14.54.webp",
      "src": "images/40.webp"
    },
    "41": {
      "title": "Villa 21 · 10 Dec · photo 41",
      "kind": "house",
      "original": "site/photos/visit-2026-12-10/web/2026-12-10%2013.14.52.webp",
      "src": "images/41.webp"
    },
    "42": {
      "title": "Villa 21 · 10 Dec · photo 42",
      "kind": "house",
      "original": "site/photos/visit-2026-12-10/web/2026-12-10%2013.14.49.webp",
      "src": "images/42.webp"
    },
    "43": {
      "title": "Villa 21 · 10 Dec · photo 43",
      "kind": "house",
      "original": "site/photos/visit-2026-12-10/web/2026-12-10%2013.14.45.webp",
      "src": "images/43.webp"
    },
    "46": {
      "title": "Villa 21 · 10 Dec · photo 46",
      "kind": "house",
      "original": "site/photos/visit-2026-12-10/web/2026-12-10%2013.13.04.webp",
      "src": "images/46.webp"
    },
    "5": {
      "title": "Villa 21 · 10 Dec · photo 5",
      "kind": "house",
      "original": "site/photos/visit-2026-12-10/web/2026-12-10%2013.51.40.webp",
      "src": "images/5.webp"
    },
    "50": {
      "title": "Villa 21 · 10 Dec · photo 50",
      "kind": "house",
      "original": "site/photos/visit-2026-12-10/web/2026-12-10%2013.10.32.webp",
      "src": "images/50.webp"
    },
    "53": {
      "title": "Villa 21 · 10 Dec · photo 53",
      "kind": "house",
      "original": "site/photos/visit-2026-12-10/web/2026-12-10%2013.10.27.webp",
      "src": "images/53.webp"
    },
    "55": {
      "title": "Villa 21 · 10 Dec · photo 55",
      "kind": "house",
      "original": "site/photos/visit-2026-12-10/web/2026-12-10%2013.06.59.webp",
      "src": "images/55.webp"
    },
    "58": {
      "title": "Villa 21 · 10 Dec · photo 58",
      "kind": "house",
      "original": "site/photos/visit-2026-12-10/web/2026-12-10%2013.06.51.webp",
      "src": "images/58.webp"
    },
    "6": {
      "title": "Villa 21 · 10 Dec · photo 6",
      "kind": "house",
      "original": "site/photos/visit-2026-12-10/web/2026-12-10%2013.51.17.webp",
      "src": "images/6.webp"
    },
    "7": {
      "title": "Villa 21 · 10 Dec · photo 7",
      "kind": "house",
      "original": "site/photos/visit-2026-12-10/web/2026-12-10%2013.51.13.webp",
      "src": "images/7.webp"
    },
    "76": {
      "title": "Villa 21 · 10 Dec · photo 76",
      "kind": "house",
      "original": "site/photos/visit-2026-12-10/web/2026-12-10%2013.03.52.webp",
      "src": "images/76.webp"
    },
    "9": {
      "title": "Villa 21 · 10 Dec · photo 9",
      "kind": "house",
      "original": "site/photos/visit-2026-12-10/web/2026-12-10%2013.50.35.webp",
      "src": "images/9.webp"
    },
    "aseo1": {
      "title": "Villa 21 · aseo-puerta.jpg",
      "kind": "house",
      "original": "design/proposals/house/media/upper/aseo-puerta.jpg",
      "src": "images/aseo1.webp"
    },
    "bano-suite0": {
      "title": "Villa 21 · page-25-im20.jpg",
      "kind": "house",
      "original": "site/photos/appraisal/page-25-im20.jpg",
      "src": "images/bano-suite0.webp"
    },
    "bano-suite2": {
      "title": "Villa 21 · page-36-image169.jpg",
      "kind": "house",
      "original": "site/photos/building-survey/page-36-image169.jpg",
      "src": "images/bano-suite2.webp"
    },
    "buhardilla1": {
      "title": "Villa 21 · page-28-im27.jpg",
      "kind": "house",
      "original": "site/photos/appraisal/page-28-im27.jpg",
      "src": "images/buhardilla1.webp"
    },
    "buhardilla2": {
      "title": "Villa 21 · trabajo-origen.jpg",
      "kind": "house",
      "original": "site/video-stills/attic/trabajo-origen.jpg",
      "src": "images/buhardilla2.webp"
    },
    "flexible1": {
      "title": "Villa 21 · page-32-image152.jpg",
      "kind": "house",
      "original": "site/photos/building-survey/page-32-image152.jpg",
      "src": "images/flexible1.webp"
    },
    "infantil2": {
      "title": "Villa 21 · page-32-image151.jpg",
      "kind": "house",
      "original": "site/photos/building-survey/page-32-image151.jpg",
      "src": "images/infantil2.webp"
    },
    "landing": {
      "title": "Villa 21 · rellano.jpg",
      "kind": "house",
      "original": "site/video-stills/stairs/rellano.jpg",
      "src": "images/landing.webp"
    },
    "porche3": {
      "title": "Villa 21 · page-16-image82.jpg",
      "kind": "house",
      "original": "site/photos/building-survey/page-16-image82.jpg",
      "src": "images/porche3.webp"
    },
    "principal0": {
      "title": "Villa 21 · lado-cama.jpg",
      "kind": "house",
      "original": "site/video-stills/primary-bedroom/lado-cama.jpg",
      "src": "images/principal0.webp"
    },
    "salon0": {
      "title": "Villa 21 · page-31-image147.jpg",
      "kind": "house",
      "original": "site/photos/building-survey/page-31-image147.jpg",
      "src": "images/salon0.webp"
    },
    "salon16": {
      "title": "Villa 21 · IMG_2962-36s-rincon-ventanal.jpg",
      "kind": "house",
      "original": "site/video-stills/index/IMG_2962-36s-rincon-ventanal.jpg",
      "src": "images/salon16.webp"
    },
    "salon18": {
      "title": "Villa 21 · 2962-041-radiador.jpg",
      "kind": "house",
      "original": "site/video-stills/living-room/2962-041-radiador.jpg",
      "src": "images/salon18.webp"
    },
    "terraza-buhardilla0": {
      "title": "Villa 21 · page-28-im28.jpg",
      "kind": "house",
      "original": "site/photos/appraisal/page-28-im28.jpg",
      "src": "images/terraza-buhardilla0.webp"
    },
    "terraza-dormitorios3": {
      "title": "Villa 21 · page-27-im25.jpg",
      "kind": "house",
      "original": "site/photos/appraisal/page-27-im25.jpg",
      "src": "images/terraza-dormitorios3.webp"
    },
    "trastero1": {
      "title": "Villa 21 · page-32-im38.jpg",
      "kind": "house",
      "original": "site/photos/appraisal/page-32-im38.jpg",
      "src": "images/trastero1.webp"
    },
    "vestibulo0": {
      "title": "Villa 21 · page-30-im34.jpg",
      "kind": "house",
      "original": "site/photos/appraisal/page-30-im34.jpg",
      "src": "images/vestibulo0.webp"
    },
    "vestibulo2": {
      "title": "Villa 21 · puerta-frontal.webp",
      "kind": "house",
      "original": "design/proposals/house/media/ground/puerta-frontal.webp",
      "src": "images/vestibulo2.webp"
    },
    "vestidor1": {
      "title": "Villa 21 · vestidor-desde-puerta.jpg",
      "kind": "house",
      "original": "design/proposals/house/media/bedrooms/vestidor-desde-puerta.jpg",
      "src": "images/vestidor1.webp"
    },
    "vestidor2": {
      "title": "Villa 21 · vestidor-hacia-bano.jpg",
      "kind": "house",
      "original": "design/proposals/house/media/bedrooms/vestidor-hacia-bano.jpg",
      "src": "images/vestidor2.webp"
    },
    "vestidor3": {
      "title": "Villa 21 · IMG_2968-24s-armario-abierto.jpg",
      "kind": "house",
      "original": "site/video-stills/index/IMG_2968-24s-armario-abierto.jpg",
      "src": "images/vestidor3.webp"
    },
    "d03": {
      "title": "Villa 21 · Dossier · p. 03",
      "kind": "study",
      "original": "design/dossier-images/current/page-03-01.jpg",
      "src": "images/d03.webp"
    },
    "d04": {
      "title": "Villa 21 · Dossier · p. 04",
      "kind": "study",
      "original": "design/dossier-images/current/page-04-01.jpg",
      "src": "images/d04.webp"
    },
    "d08": {
      "title": "Villa 21 · Dossier · p. 08",
      "kind": "study",
      "original": "design/dossier-images/current/page-08-01.jpg",
      "src": "images/d08.webp"
    },
    "d09": {
      "title": "Villa 21 · Dossier · p. 09",
      "kind": "study",
      "original": "design/dossier-images/current/page-09-01.jpg",
      "src": "images/d09.webp"
    },
    "d10": {
      "title": "Villa 21 · Dossier · p. 10",
      "kind": "study",
      "original": "design/dossier-images/current/page-10-01.jpg",
      "src": "images/d10.webp"
    },
    "d12": {
      "title": "Villa 21 · Dossier · p. 12",
      "kind": "study",
      "original": "design/dossier-images/current/page-12-01.jpg",
      "src": "images/d12.webp"
    },
    "d13": {
      "title": "Villa 21 · Dossier · p. 13",
      "kind": "study",
      "original": "design/dossier-images/current/page-13-01.jpg",
      "src": "images/d13.webp"
    },
    "d58-02": {
      "title": "Villa 21 · Dossier · p. 58",
      "kind": "study",
      "original": "design/dossier-images/current/page-58-02.jpg",
      "src": "images/d58-02.webp"
    },
    "d59-02": {
      "title": "Villa 21 · Dossier · p. 59",
      "kind": "study",
      "original": "design/dossier-images/current/page-59-02.jpg",
      "src": "images/d59-02.webp"
    },
    "d60-03": {
      "title": "Villa 21 · Dossier · p. 60",
      "kind": "study",
      "original": "design/dossier-images/current/page-60-03.jpg",
      "src": "images/d60-03.webp"
    },
    "d61-02": {
      "title": "Villa 21 · Dossier · p. 61",
      "kind": "study",
      "original": "design/dossier-images/current/page-61-02.jpg",
      "src": "images/d61-02.webp"
    },
    "d62-01": {
      "title": "Villa 21 · Dossier · p. 62",
      "kind": "study",
      "original": "design/dossier-images/current/page-62-01.jpg",
      "src": "images/d62-01.webp"
    },
    "d63-03": {
      "title": "Villa 21 · Dossier · p. 63",
      "kind": "study",
      "original": "design/dossier-images/current/page-63-03.jpg",
      "src": "images/d63-03.webp"
    },
    "dcorner": {
      "title": "Villa 21 · Projector · stand study",
      "kind": "study",
      "original": "design/proposals/living-room/rincon/images/salon-0-room.jpg",
      "src": "images/dcorner.webp"
    },
    "ddining": {
      "title": "Villa 21 · Salón · from the hall",
      "kind": "study",
      "original": "design/proposals/living-room/images/acceso.webp",
      "src": "images/ddining.webp"
    },
    "dhearth": {
      "title": "Villa 21 · Salón · fireplace view",
      "kind": "study",
      "original": "design/proposals/living-room/images/chimenea.webp",
      "src": "images/dhearth.webp"
    },
    "dmain": {
      "title": "Villa 21 · Dossier · p. 65",
      "kind": "study",
      "original": "design/dossier-images/current/page-65-01.png",
      "src": "images/dmain.webp"
    },
    "dsofa": {
      "title": "Villa 21 · Salón · sofa view",
      "kind": "study",
      "original": "design/proposals/living-room/images/sofa.webp",
      "src": "images/dsofa.webp"
    }
  }
};
