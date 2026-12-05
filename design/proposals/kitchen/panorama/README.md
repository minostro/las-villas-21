# Cocina · Villa 21

[Recorrer la cocina en 360°](index.html) · [Comparar la planta y las fotos de la casa](escala.html) · [Probar los demás acabados TERRA](../selector/index.html)

El suelo del modelo es un damero TERRA TA003 de 15 × 15 cm en T2 y 1A. La pared lleva TA030 de 15 × 5 cm en 1A, colocada en vertical. Se conservan las cajas de los muebles en la propuesta, con frentes planos blancos, tiradores de barra y puertas elevables de cristal esmerilado a ambos lados de la campana. La vitrina del frente de lavado mantiene sus dos hojas verticales. La ventana se representa en madera miel con estor de lino crudo. La [imagen seleccionada](../terra-pared-y-suelo/damero-pared-1a.png) sirve de referencia de acabados.

## Cómo se reconstruyó

La [planta baja acotada](../../../../plans/dimensioned-floor-plans.pdf) fija la L y la relación de la cocina con el salón, el distribuidor, el aseo y la terraza de acceso. El cuerpo principal mide aproximadamente 3,22 × 4,93 m entre las caras dibujadas de los muros. El retranqueo del aseo ocupa unos 1,40 × 1,30 m. Las longitudes de los frentes, el ancho de los huecos, las alturas y el vuelo de la mesa están pendientes de medición en la casa.

### Fregadero de esquina

Los propietarios confirmaron que el fregadero existente ocupa el encuentro entre el frente de cocción y la pared de la ventana. La cubeta está en el brazo de la placa. El grifo nace en la unión de los dos brazos, y el escurridor gira hacia la derecha bajo la ventana y termina antes del lavavajillas. Las dimensiones exactas de la pieza y del recorte de granito quedan pendientes de medición. [Foto de inspección, pág. 38](../../../../site/photos/building-survey/page-38-image178.jpg) · [Segundo ángulo](../../../../site/photos/building-survey/page-38-image179.jpg) · [Foto y modelo de la esquina](escala.html#fregadero)

La escena comprueba estas relaciones antes de renderizar cada variante. Para hacer solo la comprobación, ejecuta `python scene.py --check-layout` en el entorno de Blender indicado en el guion.

| Dirección | Referencia de la vivienda |
| --- | --- |
| Ventana y salida a la terraza | [Conjunto desde dentro, inspección pág. 38](../../../../site/photos/building-survey/page-38-image179.jpg) · [ventana frontal, pág. 18](../../../../site/photos/building-survey/page-18-image90.jpg) · [fachada desde fuera](../../../../site/photos/appraisal/page-33-im40.jpg) |
| Vitrina, aparatos de lavado y mesa | [Inspección, pág. 38](../../../../site/photos/building-survey/page-38-image180.jpg) |
| Paso al salón y puerta del pasillo | [Foto desde la cocina, inspección pág. 28](../../../../site/photos/building-survey/page-28-image133.jpg) · [IMG_2963 a los 4,2 s, puerta desde el pasillo](../../../../site/walkthroughs/IMG_2963.mp4#t=4.2) |
| Frigorífico, horno y fogones | [Inspección, pág. 38](../../../../site/photos/building-survey/page-38-image178.jpg) · [vista desde la entrada, tasación pág. 31](../../../../site/photos/appraisal/page-31-im35.jpg) |

## Archivos y reproducción

La [escena de Blender](scene.py) genera las cuatro panorámicas con una cámara esférica fija, la planta ortográfica y dos cámaras rectilíneas opuestas. Los controles del visor conservan el encuadre al cambiar el acabado o la mesa. La versión sin mesa retira el vuelo de granito que sobresale de la vitrina, su apoyo y las dos sillas.

El acabado fotográfico conserva la misma geometría. El granito reproduce una muestra del tablero de la propia cocina en la foto de inspección de la pág. 38. Para el grano de la terracota se usan las fotos de las muestras [1A](../../../../materials/terra/1A-ta018-official.webp) y [T2](../../../../materials/terra/T2-ta018-official.webp). El corte y las juntas se modelan aparte, con las medidas de TA003 y TA030. Los cuatro JPEG son equirectangulares de 5120 × 2560 píxeles, renderizados a su resolución de entrega.

El origen del modelo es el centro de la envolvente interior. El eje +Y mira hacia la ventana, +X hacia el frente de lavado y Z mide la altura sobre el suelo. La cámara esférica está en (−0,04, −0,74, 1,55) m. La vista desde la entrada sale de (−0,39, −2,26, 1,55) y la inversa, de (+0,44, +2,02, 1,55). Ambas usan 24 mm sobre un sensor de 36 mm. El punto de vista de la planta está a 8 m sobre el origen y mira verticalmente hacia abajo.

La mesa se representa con un tablero de 1,22 × 0,59 m a 0,78 m de altura. En la sección transversal frente a la mesa quedan unos 0,77 m hasta la encimera opuesta o 0,73 m hasta el tirador del horno. Retirando la mesa y las sillas se obtienen unos 1,99 m entre las dos encimeras en esa misma sección. Estas tres cifras son del modelo.

Las órdenes de renderizado y sus dependencias se indican al principio de la escena. Después de renderizar los cuatro JPEG, ejecuta `python3 bundle_local.py` desde esta carpeta para actualizar las copias del visor sin conexión. Con Chrome y Playwright, `node verify.cjs` comprueba desde disco el tamaño nativo, el giro, el cambio de mesa, la descarga de los cuatro archivos y el enlace a la foto de la casa. También acepta la URL de la página servida por HTTP.
