# Cocina · Villa 21

[Recorrer la cocina en 360°](index.html) · [Fotos de la visita y dossier](index.html#referencias) · [Medidas y planos](index.html#medidas)

El suelo del modelo es un damero TERRA TA003 de 15 × 15 cm en T2 y 1A. La pared lleva TA030 de 15 × 5 cm en 1A, colocada en vertical. Se conservan las cajas de los muebles en la propuesta, con frentes planos blancos, tiradores de barra y puertas elevables de cristal esmerilado a ambos lados de la campana. La vitrina del frente de lavado mantiene sus dos hojas verticales. La ventana se representa en madera miel con estor de lino crudo. La [imagen seleccionada](../terra-pared-y-suelo/damero-pared-1a.png) sirve de referencia de acabados.

## Cómo se reconstruyó

La [planta baja acotada](../../../../plans/dimensioned-floor-plans.pdf) fija la L y la relación de la cocina con el salón, el distribuidor, el aseo y la terraza de acceso. El cuerpo principal mide aproximadamente 3,22 × 4,93 m entre las caras dibujadas de los muros. El retranqueo del aseo ocupa unos 1,40 × 1,30 m. Las longitudes de los frentes, el ancho de los huecos, las alturas y el paso entre encimeras están pendientes de medición en la casa.

### Fregadero de esquina

Los propietarios confirmaron que el fregadero existente ocupa el encuentro entre el frente de cocción y la pared de la ventana. La cubeta está en el brazo de la placa. El grifo nace en la unión de los dos brazos, y el escurridor gira hacia la derecha bajo la ventana y termina antes del lavavajillas. Las dimensiones exactas de la pieza y del recorte de granito quedan pendientes de medición. [Foto de inspección, pág. 38](../../../../site/photos/building-survey/page-38-image178.jpg) · [Segundo ángulo](../../../../site/photos/building-survey/page-38-image179.jpg) · [Foto y modelo de la esquina](index.html#foto-coccion)

La escena comprueba estas relaciones antes de renderizar cada variante. Para hacer solo la comprobación, ejecuta `python scene.py --check-layout` en el entorno de Blender indicado en el guion.

| Dirección | Referencia de la vivienda |
| --- | --- |
| Ventana y salida a la terraza | [Conjunto desde dentro, inspección pág. 38](../../../../site/photos/building-survey/page-38-image179.jpg) · [ventana frontal, pág. 18](../../../../site/photos/building-survey/page-18-image90.jpg) · [fachada desde fuera](../../../../site/photos/appraisal/page-33-im40.jpg) |
| Vitrina, aparatos de lavado y mesa | [Inspección, pág. 38](../../../../site/photos/building-survey/page-38-image180.jpg) |
| Paso al salón y puerta del pasillo | [Foto desde la cocina, inspección pág. 28](../../../../site/photos/building-survey/page-28-image133.jpg) · [IMG_2963 a los 4,2 s, puerta desde el pasillo](../../../../site/walkthroughs/IMG_2963.mp4#t=4.2) |
| Frigorífico, horno y fogones | [Inspección, pág. 38](../../../../site/photos/building-survey/page-38-image178.jpg) · [vista desde la entrada, tasación pág. 31](../../../../site/photos/appraisal/page-31-im35.jpg) |

## Archivos y reproducción

La [escena de Blender](scene.py) conserva el frente fijo de la vitrina y su encimera. Los propietarios retiraron de la propuesta el tablero saliente, sus apoyos y las dos sillas. Esta decisión se aplica a las dos cámaras del 360°, las tres fotografías editables, las vistas a escala y la planta. Las fotografías originales documentan la visita.

Cada ángulo del inventario tiene una fila en la galería. Tres vistas del modelo se identifican como vistas próximas a la toma original. Para los detalles sin estudio se muestra la fuente con su posición aproximada en planta. Las láminas históricas de las páginas 3 y 31 se abren junto a su vista correspondiente.

El acabado fotográfico conserva la misma geometría. El granito reproduce una muestra del tablero de la propia cocina en la foto de inspección de la pág. 38. Para el grano de la terracota se usan las fotos de las muestras [1A](../../../../materials/terra/1A-ta018-official.webp) y [T2](../../../../materials/terra/T2-ta018-official.webp). El corte y las juntas se modelan aparte, con las medidas de TA003 y TA030. Los cuatro JPEG son equirectangulares de 5120 × 2560 píxeles, renderizados a su resolución de entrega.

El origen del modelo es el centro de la envolvente interior. El eje +Y mira hacia la ventana, +X hacia el frente de lavado y Z mide la altura sobre el suelo. Las cámaras esféricas están en (−0,04, −0,74, 1,55) m y (+0,44, +2,02, 1,55) m. La vista desde la entrada sale de (−0,39, −2,26, 1,55) y la inversa, de (+0,44, +2,02, 1,55). Ambas usan 24 mm sobre un sensor de 36 mm. El punto de vista de la planta está a 8 m sobre el origen y mira verticalmente hacia abajo.

Entre los frentes fijos quedan unos 1,99 m en la sección que ocupaba la mesa, según el modelo. Falta medir el paso entre encimeras en la casa.

Para reproducir el visor, genera las panorámicas con `scene.py --camera central` y `--camera ventana`, en acabado de modelo y con `--fotografico`. Ejecuta `bundle_local.py` para regenerar los JPEG incrustados. Cada cámara y la planta tienen pases `--finish-pass surfaces`, `joinery` y `light`. El último renderiza las superficies lisas y el cristal transparente. [El empaquetador](pack_finishes.py) prepara los mapas de acabados para HTTP y disco. El selector aplica las tramas TERRA en metros sobre las superficies visibles del modelo.

En las dos cámaras, genera las máscaras `surfaces`, `joinery` y `backsplash` a 5120 × 2560 píxeles. La escena usa al menos 128 muestras por píxel para conservar el contorno del estor, las carpinterías y los estantes. Bajo la ventana, el salpicadero llega a la cara inferior del alféizar y acaba a ras del extremo del copete de granito.
