# Selector de cocina de Villa 21

Abre [el selector](index.html) en un navegador. La página puede abrirse directamente desde el disco. Arranca en la [vista con pared 1A](../terra-pared-y-suelo/damero-pared-1a.png), damero T2 y 1A, muebles blancos y madera miel.

La pared admite los 11 colores lisos de TA030. Cada baldosa del damero admite los 11 lisos y los siete veteados Flow de TA003. Selecciona **Baldosa A** o **Baldosa B** para cambiar su tono. **Intercambiar A y B** invierte el dibujo. Las 306 disposiciones de suelo, los 11 colores de pared, tres acabados de muebles y tres tonos de carpintería dan 30.294 vistas.

**Fijar y comparar** conserva una vista mientras cambias la otra. **Guardar imagen** descarga el JPEG de la combinación actual.

| Acabado | Pared vertical, TA030, 15 × 5 cm | Suelo cuadrado, TA003, 15 × 15 cm |
| --- | --- | --- |
| Liso | [2B](https://terra-tiles.com/es/ta030-2b) | [2B](https://terra-tiles.com/es/ta003-2b) |
| Liso | [T2](https://terra-tiles.com/es/ta030-t2) | [T2](https://terra-tiles.com/es/ta003-t2) |
| Liso | [10B](https://terra-tiles.com/es/ta030-10b) | [10B](https://terra-tiles.com/es/ta003-10b) |
| Liso | [9A](https://terra-tiles.com/es/ta030-9a) | [9A](https://terra-tiles.com/es/ta003-9a) |
| Liso | [7A](https://terra-tiles.com/es/ta030-7a) | [7A](https://terra-tiles.com/es/ta003-7a) |
| Liso | [6B](https://terra-tiles.com/es/ta030-6b) | [6B](https://terra-tiles.com/es/ta003-6b) |
| Liso | [1A](https://terra-tiles.com/es/ta030-1a) | [1A](https://terra-tiles.com/es/ta003-1a) |
| Liso | [8B](https://terra-tiles.com/es/ta030-8b) | [8B](https://terra-tiles.com/es/ta003-8b) |
| Liso | [T3](https://terra-tiles.com/es/ta030-t3) | [T3](https://terra-tiles.com/es/ta003-t3) |
| Liso | [3B](https://terra-tiles.com/es/ta030-3b) | [3B](https://terra-tiles.com/es/ta003-3b) |
| Liso | [T1](https://terra-tiles.com/es/ta030-t1) | [T1](https://terra-tiles.com/es/ta003-t1) |
| Flow | — | [2BF](https://terra-tiles.com/es/ta003-2bf) |
| Flow | — | [6BF](https://terra-tiles.com/es/ta003-6bf) |
| Flow | — | [9AF](https://terra-tiles.com/es/ta003-9af) |
| Flow | — | [7AF](https://terra-tiles.com/es/ta003-7af) |
| Flow | — | [1AF](https://terra-tiles.com/es/ta003-1af) |
| Flow | — | [3BF](https://terra-tiles.com/es/ta003-3bf) |
| Flow | — | [T1F](https://terra-tiles.com/es/ta003-t1f) |

Las muestras de la interfaz proceden de la [paleta TERRA del proyecto](../../../../materials/terra/paleta-colores.png). Cada ficha enlazada confirma la pareja de color y formato. Los veteados del suelo se han proyectado a partir de las fotografías de nueve piezas que muestra TERRA para cada referencia Flow. Los tonos y la disposición de las vetas son aproximaciones visuales. Los nombres descriptivos facilitan leer los códigos del fabricante.

## Regenerar las vistas

Desde esta carpeta, ejecuta `python3 render.py` con NumPy y Pillow 10.2 o posterior. El script aplica las máscaras a la [vista de referencia](../terra-pared-y-suelo/damero-pared-1a.png) y guarda los datos JPEG en `catalogo/`. Las vistas con los mismos muebles y carpintería comparten una parte superior por color de pared y una parte inferior por par de baldosas. El navegador une los bytes ya codificados al mostrar o guardar una selección. La carpeta `vistas/` conserva los archivos de la prueba inicial.
