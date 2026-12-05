# Salón y comedor · Villa 21

[Comparar la propuesta en 360°](index.html) · [Recorrer las fotos de la visita](angulos.html) · [Comprobar la escala desde ambos extremos](escala.html) · [Girar desde el centro del salón](panorama/index.html) · [Abrir el selector de acabados](../house/index.html#salon)

## Qué se ve en la visita

Se revisaron los siete vídeos del repositorio y las fotografías de inspección y tasación. La secuencia interior del salón y la salida al porche están en IMG_2962. El inicio de IMG_2963 aporta el contracampo hacia el distribuidor. En la galería se puede abrir cada imagen a su resolución original y saltar al momento del vídeo que la sitúa.

| Punto de vista | Evidencia |
| --- | --- |
| Umbral interior, mirando hacia el jardín | IMG_2962, 0:01 |
| Comedor hacia el ventanal | IMG_2962, 0:24, dirección próxima a la vista dibujada en la página 65 |
| Giro hacia la chimenea y el ventanal | IMG_2962, 0:21,6 |
| Frente a la chimenea | Inspección, imagen 147 |
| De la chimenea hacia la pared del sofá propuesto | Tasación, imagen 41, vista oblicua de esa pared |
| Del ventanal hacia el comedor | Inspección, imagen 119, y giro de IMG_2962 a 0:10,6. La pared posterior se documenta por partes |
| Desde el porche hacia dentro | IMG_2962, aproximadamente 1:36,6 |
| Del salón al distribuidor | IMG_2963, 0:00 |
| Encuentro con la corredera | IMG_2962, 0:47, e inspección, imagen 100 |
| Paso lateral y resalte del hogar | Inspección, imágenes 137 y 138 |

## La distribución representada

La última lámina del [dossier](../../dossiers/villa-21-current.pdf#page=65) muestra un sofá largo frente a la chimenea y dos pufs de pera en el extremo próximo al comedor, orientados hacia el jardín. La página 26 fija el blanco cálido para puertas y ventanal. El porche cubierto, su mesa y la reja del hueco aparecen en la visita. La imagen original de la página 65 se conserva íntegra.

Las siete reconstrucciones fotográficas reinterpretan ese diseño desde otras direcciones. El recorte, los pequeños detalles de carpintería y la vegetación pueden variar entre imágenes. La galería distingue las dos vistas de detalle en las que ambos paneles son fotografías de la casa. Los [encargos de imagen](images/prompts.json) documentan las instrucciones y las referencias. El [inventario](../../../inventory.csv) identifica el origen de cada recurso.

La panorámica proyecta una sola escena y conserva el mismo punto de vista al girar. El [plano original](../../../plans/dimensioned-floor-plans.pdf) da una crujía de 6,05 m y un fondo de 7,00 m. Trazando las caras de los muros se estima un interior de unos 5,60 × 6,63 m (37 m²). Las dos vistas de comprobación se renderizan desde el umbral y desde la corredera, con la misma cámara rectilínea de 24 mm de focal, sensor de 36 mm de ancho y altura de 1,56 m. La versión fotográfica del 360° interpreta los materiales. La versión geométrica y la planta comparten exactamente las huellas del mobiliario.

Para estudiar el giro de las hojas del distribuidor, la mesa del modelo se desplazó 53 cm hacia el lado de la cocina. Las separaciones mínimas en planta entre sillas recogidas y pufs son de unos 23 y 18 cm. En el lado opuesto, entre los respaldos y la pared quedan unos 3 cm. Para comprobar estos márgenes hay que medir el ancho y fondo interiores terminados, el sofá, la mesa, las sillas y los pufs.

Para reproducir el panorama se usa [la escena](panorama/scene.py). Después de actualizar el JPEG se puede regenerar el [recurso de apertura desde disco](panorama/bundle_local.py).

## Distribución y acabados en los dos extremos

La página del salón abre desde el umbral. La segunda cámara está junto a la corredera. Ambas usan las posiciones de las cámaras rectilíneas, a 1,56 m de altura, y abren con 74° de campo horizontal. Al girar o cambiar de distribución se conserva la dirección de la mirada. La foto hacia el comedor muestra parte del muro y de sus puertas. La galería conserva las demás referencias de esa dirección.

Las dos variantes salen de la misma escena. Al retirar los pufs se retiran también sus sombras y se ve el suelo que tapaban. La planta conserva el porche arriba. El selector aplica el catálogo compartido TERRA al suelo y, opcionalmente, a la pared del comedor, con el formato y color independientes para cada superficie. Las repeticiones se proyectan en metros y respetan los huecos y las oclusiones de los muebles.

Para regenerar los recursos, ejecuta desde `panorama/` la escena para las cámaras `--camera umbral` y `--camera corredera`, y para `--view planta --width 1100`. Usa `--samples 56 --finish-mask` y `--output estudio/<cámara>-con.jpg`. Repite con `--sin-pufs` y el sufijo `-sin.jpg`. Ejecuta `estudio_assets.py` para empaquetar los mapas de acabados y sus versiones de apertura desde disco.
