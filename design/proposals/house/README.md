# Estancias de Villa 21

Abre el [selector de estancias](index.html) desde el disco o desde un servidor local. En **Cambiar de estancia** puedes elegir entre 18 espacios. Hay 41 vistas de la vivienda. La [cocina](../kitchen/selector/index.html) conserva su propio selector y sus tres cámaras.

| Espacios | Qué se puede explorar |
| --- | --- |
| Salón y comedor | Retirar la mesa de centro para ver el paso, probar la carpintería en blanco cálido y comparar el panal desde dos posiciones. |
| Vestíbulo, pasillo y escalera | Probar una pasillera, un zócalo cerámico y acabados independientes para las huellas y las tabicas. Los cantos de madera siguen visibles. |
| Cuatro dormitorios y vestidor | Ver los pasos junto a las camas y los armarios. Hay alfombras de medidas concretas, una alfombra infantil que se puede retirar y colchas de lino opcionales en tres dormitorios. |
| Baños y aseo | Elegir el suelo y los paños cerámicos por separado. En la suite se puede ocultar la alfombrilla junto a la bañera. |
| Buhardilla | Ver el suelo junto al sofá, desde el extremo opuesto y en el rincón de trabajo. |
| Terraza de entrada, porche y dos terrazas superiores | Ocultar la canasta, el comedor exterior, el tendedero o el soporte de manguera en su estancia para ver el espacio libre. |
| Trastero | Ver las estanterías desde la puerta y desde dentro, con los objetos sueltos o con el centro despejado. El aparcamiento de acceso es comunitario. |

Cada estancia ofrece tres propuestas editables. Puedes partir de una de ellas y cambiar un elemento, un formato o un color sin perder la posibilidad de comparar.

Desactiva **Probar suelo TERRA** para comparar muebles, textiles o revestimientos sobre el pavimento existente. **Ver foto original** recupera la fotografía de esa cámara. **Fijar y comparar** permite conservar una propuesta mientras se cambia la otra. Al cambiar de ángulo, las dos propuestas usan la misma cámara. **Guardar imagen** exporta un JPEG con los píxeles de la vista actual. Las preferencias y la comparación se guardan por estancia en el navegador.

## Fuentes, escala y acabados

Cada estancia incluye su referencia del dossier y un enlace a las páginas correspondientes. **Plano, fuentes y medidas** identifica la foto o el fotograma y las cotas empleadas. El recuadro sobre el plano ubica la estancia. Las cotas escritas son la referencia para el espacio común a las distintas cámaras. La proyección de las juntas y las dimensiones libres junto a muebles son aproximadas. El frente de la parcela y el sótano requieren medidas adicionales. En el trastero, la malla fotográfica parte de una baldosa existente de 40 cm de lado como hipótesis por verificar. Las imágenes de superficies ocultas por objetos son reconstrucciones. [Plano acotado](../../../plans/dimensioned-floor-plans.pdf) · [Dossier de diseño](../../dossiers/villa-21-current.pdf)

Los selectores usan las 25 formas, los colores y las dimensiones del [catálogo compartido con la cocina](../kitchen/selector/formas.js). El área visible de cada superficie se recorta alrededor de muebles y sanitarios. Una proyección en centímetros coloca el material sobre cada plano. Todas las formas comparten una muestra de color por código. La página 55 del dossier ilustra TA019 en 2B. Para conservar ese color, el salón arranca con el hexágono TA018 que sí figura en 2B en el catálogo del proyecto.

## Reproducir el selector

- Para generar las tramas y las texturas a partir de las muestras del repositorio, ejecuta `python3 build_materials.py` en esta carpeta con NumPy y Pillow.
- Los archivos de `rooms/` identifican cada cámara, los materiales iniciales y los elementos opcionales. Los contornos se expresan como fracciones del ancho y el alto de la imagen. Los cuatro puntos de calibración proyectan un rectángulo de dimensiones conocidas o estimadas, expresadas en centímetros. Cada ángulo incluye su procedencia.
- Tras cambiar un recurso fotográfico o material, ejecuta `node bundle_offline.cjs`. Los paquetes de `offline/` permiten abrir el selector directamente desde el disco sin una conexión externa. Desde un servidor se leen las fotos originales del repositorio.
- Con Playwright y Chrome instalados, ejecuta `node verify.cjs` para comprobar las selecciones, todas las cámaras y la exportación desde el disco. El mismo comando acepta la URL de una copia servida por HTTP.
