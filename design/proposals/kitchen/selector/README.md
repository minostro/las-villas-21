# Selector de cocina de Villa 21

Abre [el selector](index.html) en un navegador. La página puede abrirse directamente desde el disco. Arranca en la [vista con pared 1A](../terra-pared-y-suelo/damero-pared-1a.png), damero T2 y 1A, muebles blancos y madera miel.

La prueba incluye 162 imágenes ya guardadas. Se combinan tres colores de pared, seis maneras de colocar dos tonos distintos en el damero, tres acabados de muebles y tres tonos de carpintería. **Fijar y comparar** conserva una vista mientras se cambian los acabados de la otra. **Guardar imagen** descarga la selección actual.

| Color | Pared vertical, TA030, 15 × 5 cm | Suelo cuadrado, TA003, 15 × 15 cm |
| --- | --- | --- |
| T2 | [Ficha de pared](https://terra-tiles.com/es/ta030-t2) | [Ficha de suelo](https://terra-tiles.com/es/ta003-t2) |
| 1A | [Ficha de pared](https://terra-tiles.com/es/ta030-1a) | [Ficha de suelo](https://terra-tiles.com/es/ta003-1a) |
| 7A | [Ficha de pared](https://terra-tiles.com/es/ta030-7a) | [Ficha de suelo](https://terra-tiles.com/es/ta003-7a) |

Las muestras de baldosa del selector provienen de la [paleta TERRA aportada al proyecto](../../../../materials/terra/paleta-colores.png). El tratamiento de color sobre la foto aproxima el acabado en la cocina. Los colores de pintura y madera son estudios visuales. La madera comprende el marco, las contraventanas y la carpintería visible a la derecha.

## Regenerar las vistas

Desde esta carpeta, ejecuta `python3 render.py` con Pillow y NumPy instalados. Las máscaras del script se ajustan al encuadre de la vista 1A. El [estudio con pared rojiza](../terra-pared-y-suelo/damero-pared-rojiza.png) ayuda a aislar los azulejos alrededor de grifos y enchufes. Las imágenes de `vistas/` se nombran con el color de pared, las dos baldosas del suelo, el acabado de los muebles y el de la madera. La página intercambia esos archivos con cada selección.
