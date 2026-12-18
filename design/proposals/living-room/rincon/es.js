const choices={
  A:['Mueble bajo de roble','Dos cajones para cables y juegos. La encimera se ensancha hacia la pared y deja sitio para una bandeja, libros o una lámpara.','62 cm delante · 92 cm detrás · 96 cm de fondo · ≈42 cm de alto'],
  B:['Mesa auxiliar y librería de roble','Un cajón acanalado y un hueco bajo el proyector. Dos estantes poco profundos y una cesta aprovechan la pared del fondo.','48 cm delante · 94 cm detrás · 104 cm de fondo · 112 cm de alto'],
  C:['Librería alta de roble','Cinco estantes para libros y cestas sobre un armario de puertas correderas. La mesa del proyector tiene dos cajones y ruedas para acceder al armario.','Librería de 96 × 20 × 212 cm · Mesa de 48 × 60 × 42 cm'],
  D:['Baldas de roble en L','Tres baldas con iluminación suave doblan la esquina y terminan antes de la cortina. Un cajón acanalado y una cesta permiten guardar los objetos pequeños.','104 cm de ancho · 84 cm de lateral · Última balda a 149 cm'],
  0:['Soporte del proyector','El modelo de partida coloca el proyector sobre un pequeño pedestal junto al brazo del sofá.','44 cm de ancho · 40 cm de fondo · ≈42 cm de alto']
};
const details={
 C:{
  plan:'Entre la mesa de 60 cm de fondo y la librería de 20 cm quedan 24 cm. Desplaza la mesa hacia delante para acceder al armario.',
  open:'El armario de puertas correderas admite cajas pequeñas. Puedes guardar lo de uso diario en los cajones para tenerlo a mano sin mover la mesa.',
  room:'Las ruedas con freno permiten desplazar la mesa con el proyector apagado. Una marca discreta en el suelo facilitaría volver a alinear la lente.',
  wide:'Los 20 cm de fondo sirven para libros de bolsillo y cajas pequeñas. Los cajones junto al sofá admiten objetos más grandes.'
 },
 D:{
  plan:'Cada balda tiene 24 cm de fondo en la pared trasera y unos 22 cm en la lateral. El lateral acaba unos 20 cm antes de la cortina recogida.',
  open:'El cajón guarda los cables y mandos. El hueco abierto sirve para libros y la cesta para accesorios.',
  room:'La mesa de 50 cm de ancho se une al mueble bajo. Un pasacables evita que el cable del proyector quede en el suelo.',
  wide:'Las tres baldas de roble tienen las esquinas redondeadas. La superior queda 63 cm por debajo del remate de la librería alta.'
 }
};
const names={place:'Vista frontal',finish:'Detalle',angle:'Desde el sofá',wall:'Vista del salón',whole:'Planta del salón',service:'Acceso al radiador',reverse:'Desde la cortina',full:'Rincón del sofá',room:'Detalle del proyector',open:'Cajón abierto',plan:'Planta con medidas aproximadas',wide:'Vista del salón'};
function radiatorCopy(id){
 const far=farRight(id),skin=hasScreen(id);
 const position=far?'A la derecha':'Centrado';
 const finish=skin?'Frente de roble desmontable':'Radiador blanco a la vista';
 const size=skin?'Frente de 110 cm':'Radiador de 100 cm';
 const gaps=far?(skin?'121 cm al sofá · 20 cm a la pared':'126 cm al sofá · 25 cm a la pared'):(skin?'Unos 70 cm a cada lado':'Unos 75 cm a cada lado');
 let copy=far?'El radiador se acerca a la puerta de la cocina y deja más pared libre junto al sofá.':'El radiador queda centrado entre el brazo del sofá y la pared del fondo. Su eje queda a unos 125 cm de la esquina.';
 if(finishes())copy=skin?'El panel desmontable repite el roble de los cajones. La parte superior y los laterales quedan abiertos, con la válvula por fuera.':'Las aletas blancas se integran en la pared. La válvula queda accesible y se conserva todo el espacio de paso.';
 if(view==='whole')copy=(far?'El radiador se acerca a la cocina.':'El radiador queda centrado en el hueco.')+' Con las sillas en las posiciones del modelo, desde el '+(skin?'frente de roble':'radiador')+' al borde de la mesa quedan unos '+(skin?'128':'137')+' cm.';
 if(view==='finish'&&!finishes())copy=(far?'Junto a la cocina. ':'En el centro. ')+(skin?'El frente desmontable sobresale unos 9 cm del radiador.':'Esmalte blanco con la válvula del lado del sofá. Las tuberías son orientativas.');
 if(view==='wall')copy='La librería en L se mantiene junto a la cortina. '+(skin?'El frente repite el acabado acanalado de los cajones al otro lado del salón.':'El radiador blanco deja que destaque el roble de la librería.');
 return [finishes()?finish:position,copy,size+' · '+gaps];
}
function plusCopy(id){
 const moved=atRight(id),inside=stowed(id);
 const place=moved?'Con el rincón libre':'Con el radiador en su sitio';
 const title=isPair()?(inside?'Proyector recogido':'Bandeja extendida'):place;
 const sizes=moved?'Mueble de 96 × 50 × 75 cm · Baldas de 104 × 84 cm':'Mueble de 96 × 50 × 75 cm · Baldas de 150 × 84 cm';
 const caption={
  full:isPair()?(inside?'El proyector y el mando se guardan en un hueco iluminado junto a los libros. Los tres cajones acanalados sirven para accesorios.':'La bandeja avanza 44 cm. La lente queda a 50 cm del suelo y a '+(moved?'4,60 m':'3,87 m')+' de la pared de proyección.'):
    (moved?'El sofá vuelve a la pared y la balda inferior en L hace de tapa de la librería. El mueble se retrasa 73 cm.':'La librería queda 73 cm por delante del radiador. El sofá avanza 35 cm hacia la chimenea y se desplaza 46 cm hacia el comedor.'),
  service:moved?'El radiador a la vista queda centrado entre el sofá y la pared del fondo. Comprueba el recorrido de las tuberías y el giro de la puerta de la cocina.':'La librería se adelanta al radiador. La balda inferior empieza 38 cm por encima de su altura estimada. Hay que comprobar el acceso y el espacio de ventilación.',
  whole:moved?'El radiador pasa al comedor. La cota de 137 cm llega al borde de la mesa. Entre el sofá y el radiador quedan unos 75 cm.':'El radiador se mantiene en su sitio. El mueble y el sofá se adelantan. Entre el sofá y la mesa de centro quedan unos 67 cm.',
  plan:moved?'La base cabe entre el sofá y la cortina recogida. La balda inferior en L cubre el espacio trasero. Se ocultan las baldas superiores en planta.':'La librería queda a 87 cm de la pared y a 73 cm del frente estimado del radiador. Se ocultan las baldas superiores en planta.',
  open:inside?'El cajón superior sirve para accesorios pequeños. La bandeja queda recogida encima.':'En el cajón más profundo caben libros. La bandeja tiene guías propias sobre los dos cajones pequeños.',
  room:inside?'Apaga el proyector antes de guardarlo en la librería. El pasacables se mueve con la bandeja.':'Con la bandeja fuera, las rejillas quedan al aire. La distancia a la pared de la chimenea es de unos '+(moved?'4,60 m.':'3,87 m.'),
  wide:moved?'El traslado libera la pared de detrás del sofá y el rincón junto a las cortinas.':'La balda elevada deja espacio sobre el radiador previsto. El sofá queda más adelantado y más cerca del comedor.',
  reverse:moved?'Desde el jardín se ve cómo encaja la librería junto al brazo del sofá. El lateral corto termina antes de la cortina.':'Desde las puertas del jardín se aprecia el espacio entre el radiador y el proyector, detrás de la librería.'
 };
 return [view==='service'&&isPair()?(inside?'Posición del radiador':'Vista lateral'):title,caption[view],view==='whole'||view==='service'?(moved?'Centrado en el comedor · medidas estimadas':'Junto a las cortinas · medidas estimadas'):sizes];
}
const headings=['Posición del radiador','Acabados del radiador','Librería en L','Diseños previos'];
const zoomLabel='Ampliar';
const terms=['Introduce una medida válida en cada campo.','Sin margen',' cm de solape','Centrado','Espacio a cada lado','Con frente, a cada lado','Del radiador a la mesa','Eje desde la pared','A la derecha','Hasta el sofá','Hasta la pared','Del frente a la pared','Rincón actual','Hasta la librería','Hasta el brazo del sofá','Hasta la balda inferior'];
