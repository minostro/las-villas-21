# Diseño de dormitorios en 2D y 3D

Abre el [dormitorio de invitados](index.html) o el [dormitorio 2](index.html?room=flexible) desde la ficha de cada habitación. El selector de la cabecera permite cambiar de dormitorio. Cada uno conserva sus propuestas, fotos, medidas y acabados. Las pruebas dejan intactos los originales, las decisiones del resto de la casa y los muros de las habitaciones contiguas.

## Trabajar con una propuesta

- En **Muebles**, arrastra desde el catálogo o pulsa para colocar. Selecciona una pieza y cambia sus medidas en cm. Las coordenadas X e Y señalan el centro desde la esquina superior izquierda del plano. El giro se expresa en grados en el sentido de las agujas del reloj.
- En planta, mueve las esquinas para cambiar el tamaño. En el modelo elige Mover, Girar o Tamaño y arrastra la pieza. Para ajustar el ancho, desplaza el puntero en horizontal. Para el fondo, hazlo en vertical. Alt desactiva temporalmente el ajuste magnético.
- En **Estancia**, edita las dimensiones interiores, el espesor común de los muros, los huecos y los tabiques. En planta puedes arrastrar los muros y desplazar cada hueco en su pared. Al reducir el espacio, revisa las piezas y los huecos que se hayan ajustado a sus límites.
- En **Alzados**, elige una pared para ver sus elementos fijos. Los muebles que quedan por completo en la mitad más cercana a la cámara se ocultan en esta vista.
- En **Acabados**, prueba la pintura de paredes y techo, el suelo y la cerámica opcional. En invitados hay un zócalo de 35 cm junto al radiador. En el dormitorio 2 se reviste la franja entre el escritorio y la ventana. Los catálogos TERRA, las texturas y la paleta son los del resto de la casa. El techo se aprecia en Recorrido.
- El botón **+** duplica la propuesta activa. **Comparar** mantiene la misma escala en las dos plantas. La de referencia es de solo lectura. El menú de carpeta permite renombrar, importar, exportar y recuperar la distribución original. El archivo JSON contiene las medidas y los acabados de una propuesta, sin fotos ni historial.

Se guardan hasta 24 propuestas por dormitorio en el navegador actual. Los archivos JSON se importan en el dormitorio de origen. Al abrir por primera vez se toman los acabados y la pasillera del estudio del dormitorio si están disponibles en el mismo origen. El historial de cada propuesta guarda hasta 80 cambios durante la sesión. Para cambiar de navegador, equipo o dirección de acceso, exporta el JSON antes de salir.

## Modo reforma

En **Muebles**, activa **Modo reforma** y selecciona una pieza fija en el plano, en 3D o en la lista. Pulsa **Retirar de la propuesta** o la tecla Supr. El armario, el escritorio y los demás elementos fijos conservan su posición mientras sigan en la propuesta. La casilla de la ventana permite quitar las cortinas o la cenefa.

**Vaciar habitación** pide confirmación y retira también las piezas bloqueadas. Mantiene muros, tabiques, huecos, acabados y medidas. Pulsa **+** antes de vaciar para conservar una copia de tu propuesta actual. El modo se desactiva al cambiar de propuesta o recargar la página. Los cambios se guardan con la propuesta.

- **Deshacer** revierte el vaciado completo en un paso durante la sesión, incluidos los muebles añadidos por el usuario.
- **Recuperar originales** permite reponer una o todas las piezas originales ausentes, incluso después de recargar. Mantiene los demás cambios y vuelve a comprobar los solapes.
- **Comparar** muestra la distribución original a la misma escala. Las fotos de la visita y el modelo de la casa se conservan intactos.

## Dormitorio de invitados

En la carpeta de **Mis diseños**, **Recuperar distribución original** devuelve la habitación a su estado de partida, incluidos el espejo y la repisa. **Restablecer «…»** devuelve una alternativa a su primera versión. Ambos cambios afectan solo a la propuesta activa y se pueden deshacer durante la sesión.

[Camas abatibles](index.html?room=invitados&propuesta=camas-abatibles) conserva el armario, el ventilador y el radiador. Parte de la alternativa sin espejo ni repisa y también retira el cuadro de la pared de los cabeceros para dejar sitio a los dos módulos. Los botones **Subir** y **Bajar** controlan cada cama por separado. Se abre con la cama de la ventana bajada.

El [modelo Londres para colchón de 80 × 190 cm](https://www.mueblesraquel.es/tienda/cama-abatible-vertical-modelo-londres/) mide 96,6 cm de ancho y 208,5 cm de alto. Pasa de 40 a 211 cm de fondo. En el plano estimado quedan 209 cm hasta el radiador con las dos camas plegadas y 38 cm al bajar cualquiera. Solo hay unos 34 cm entre el primer módulo y el frente del armario. Antes de encargarlo, comprobar el soporte de la pared, las hojas del armario, las cortinas y el giro de las camas bajo el ventilador. El modelo comprueba el volumen exterior en las posiciones finales, sin simular el recorrido del mecanismo.

[Sin espejo ni repisa](index.html?room=invitados&propuesta=sin-espejo-ni-repisa) abre una propuesta independiente a partir de la distribución original. Conserva el radiador, sus conexiones y el resto de la habitación. Al abrir el enlace de nuevo se recupera la propuesta guardada en ese navegador. El espejo y la repisa se pueden retirar o recuperar por separado. Los archivos antiguos que agrupaban ambos elementos se separan al abrirse.

El modelo de la casa estima un espejo de 90 × 91 cm centrado a 139 cm del suelo. La repisa y sus soportes ocupan entre 73 y 89 cm de altura. Al retirarla, el radiador pasa a limitar el paso a los pies de la cama. Las medidas son aproximadas.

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

## Dormitorio 2

El escritorio se conserva bajo la ventana. Se conserva la clave interna `flexible` para mantener los enlaces, las fotos y las preferencias anteriores.

La crujía del plano mide 3,15 × 3,45 m con los cerramientos. La escala horizontal procede del ancho de fachada de 6,05 m y la vertical del tramo de 3,45 m. El trazado entre caras interiores da **aproximadamente 304 × 312 cm**. Comprobar en obra el ancho útil, los retornos del escritorio y la apertura del armario.

| Elemento | Relación con el plano y fuente |
| --- | --- |
| Puerta y armario | La puerta abre hacia dentro desde el lateral izquierdo, junto al rellano. El armario queda a la izquierda al entrar, en la pared superior del plano. Visita 13:44:30 y 13:44:37 y vídeo IMG_2965 en 00:38. |
| Escritorio, ventana y estantes | El escritorio corre bajo la ventana de la pared inferior. Dos estanterías la flanquean y hay una cenefa de tela sobre las lamas. Visita 13:44:25 e IMG_2965 en 00:14. El frente cerámico opcional queda entre la mesa y el alféizar. |
| Radiador y repisa | Están en la pared de la puerta, entre el hueco y el retorno del escritorio. Visita 13:44:29 y 13:44:30 e IMG_2965 en 00:17–00:21. |
| Cama, mesillas, cuadro y ventilador | El paisaje está sobre el cabecero de la pared derecha, con una mesilla a cada lado. El ventilador está sobre la zona de la cama. Visita 13:44:19, 13:44:20, 13:44:34 y 13:44:37. |

Las cuatro posiciones iniciales se leen de [survey.js](../house/floor-model/survey.js) a 155 cm del suelo. Desde el umbral (17, 58 cm, 67°, foto 13:44:37), hacia el escritorio (98, 85 cm, 64°, 13:44:25), hacia el armario (220, 82 cm, 64°, IMG_2965 en 00:38) y hacia la salida (78, 82 cm, 64°, 13:44:30). Son reconstrucciones aproximadas. El paso estimado de 50 cm entre cama y armario corresponde a las hojas cerradas.

El arco de la puerta cruza el borde del armario en el modelo. El ancho estimado de la hoja es de 70 cm y la distancia de la bisagra al armario es de unos 68 cm. La diferencia de 2 cm puede deberse a la precisión del dibujo. Medir ambas distancias antes de decidir si hace falta cambiar algo.

## Verificación

Desde la raíz del repositorio, con Node, Playwright y Chrome disponibles.

```sh
node --test design/proposals/studio/model.test.cjs
node design/proposals/studio/verify.cjs
node design/proposals/studio/interactions.cjs
node design/proposals/studio/bedrooms.cjs
node design/proposals/studio/renovation.cjs
```

Los cuatro últimos aceptan también la URL de la página del estudio como argumento para comprobar el paquete de publicación.
