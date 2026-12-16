# Estudio del dormitorio de invitados

Desde la [ficha del dormitorio](../house/index.html#invitados), abre [Diseñar el dormitorio en 3D](index.html). Es un espacio de prueba para una estancia rectangular. No modifica las fotos originales, las decisiones del estudio de la casa ni los muros de las habitaciones contiguas.

## Trabajar con una propuesta

- En **Muebles**, arrastra desde el catálogo o pulsa para colocar. Selecciona una pieza y cambia sus medidas en cm. Las coordenadas X e Y señalan el centro desde la esquina superior izquierda del plano. El giro se expresa en grados en el sentido de las agujas del reloj.
- En planta, mueve las esquinas para cambiar el tamaño. En el modelo elige Mover, Girar o Tamaño y arrastra la pieza. Para ajustar el ancho, desplaza el puntero en horizontal. Para el fondo, hazlo en vertical. Alt desactiva temporalmente el ajuste magnético.
- En **Estancia**, edita las dimensiones interiores, el espesor común de los muros, los huecos y los tabiques. En planta puedes arrastrar los muros y desplazar cada hueco en su pared. Al reducir el espacio, revisa las piezas y los huecos que se hayan ajustado a sus límites.
- En **Acabados**, prueba la pintura de paredes y techo, el suelo y el zócalo opcional de 35 cm del paso. Los catálogos TERRA, las texturas y la paleta son los del resto de la casa. El techo se aprecia en Recorrido.
- El botón **+** duplica la propuesta activa. **Comparar** mantiene la misma escala en las dos plantas. La de referencia es de solo lectura. El menú de carpeta permite renombrar, importar, exportar y recuperar la distribución original. El archivo JSON contiene las medidas y los acabados de una propuesta, sin fotos ni historial.

Se guardan hasta 24 propuestas en el navegador actual bajo `villa21.studio.invitados.v1`. Al abrir por primera vez se toman los acabados y la pasillera del estudio del dormitorio si están disponibles en el mismo origen. El historial de cada propuesta guarda hasta 80 cambios durante la sesión. Para cambiar de navegador, equipo o dirección de acceso, exporta el JSON antes de salir.

## Referencias y medidas por confirmar

La fuente es [Dormitorio 3, primera planta](../../../plans/dimensioned-floor-plans.pdf). La cota horizontal de 6,05 m cubre el ancho conjunto de la fachada. La banda de 2,90 m incluye los cerramientos. La vertical de 3,40 m abarca desde la partición del rellano hasta la cara exterior de la fachada. Los límites interiores trazados en [plans-data.js](../house/plans-data.js) dan **aproximadamente 261 × 310 cm**. Altura de 255 cm y grosor uniforme de 10 cm provisionales. El botón Plano original muestra el recorte junto a la planta amueblada.

| Referencia fija | Evidencia y relación con el plano |
| --- | --- |
| Puerta y armario | El plano sitúa la puerta junto a la esquina superior derecha, con giro hacia dentro. Fotos del 10/12/2026 a las 13:50:21 y 13:50:26. El armario ocupa el tramo contiguo, a la izquierda del hueco en planta. Se conserva como fijo. |
| Ventana, lamas y cortinas | Frente a la entrada, en la pared inferior. Fotos de las 13:50:23 y 13:50:35. Confirmar la luz de 159 cm y el antepecho de 85 cm. |
| Radiador, repisa y espejo | En la pared derecha del plano, frente a los pies de las camas. Foto de las 13:50:23 y vídeo IMG_2964 en 00:21. Vuelos estimados de 12 y 18 cm. |
| Cuadro y ventilador | Cuadro en la pared de los cabeceros entre las dos camas y ventilador de techo entre puerta y ventana. Fotos de las 13:50:23, 13:50:26 y 13:50:35. |

El [levantamiento compartido](../house/floor-model/survey.js) aporta las posiciones de cámara. La tabla usa coordenadas locales de la estancia inicial. Si cambias sus dimensiones, las posiciones de partida conservan su proporción. El ojo se sitúa a 155 cm. El punto de vista y el encuadre son aproximados.

| Recorrido | Centro X, Y | Campo vertical | Fuente |
| --- | --- | --- | --- |
| Entrada hacia las camas | 203, 77 cm | 74° | Visita del 10/12/2026, 13:50:23 |
| Ventana hacia el armario | 212, 266 cm | 64° | Visita del 10/12/2026, 13:50:26. El contracampo completo se reconstruye a partir de una vista parcial. |
| Hacia el espejo | 215, 256 cm | 64° | IMG_2964, 00:21 |

Las dos camas de 80 × 190 cm y el paso de unos 52 cm hasta la repisa son estimaciones. Medir el paso a la altura de la repisa y del radiador, el giro de la puerta y el espacio para abrir el armario antes de decidir. Los avisos comprueban volúmenes rectangulares orientados, límites, huecos y el arco de las puertas. Los pasos usan las proyecciones sobre los ejes del plano. No se simulan los cajones, las hojas del armario, la circulación de personas ni las instalaciones.

## Verificación

Desde la raíz del repositorio, con Node, Playwright y Chrome disponibles:

```sh
node --test design/proposals/studio/model.test.cjs
node design/proposals/studio/verify.cjs
node design/proposals/studio/interactions.cjs
```

Los dos últimos aceptan también la URL de la página del estudio como argumento para comprobar el paquete de publicación.
