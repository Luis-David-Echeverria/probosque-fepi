# Proyecto FEPI · PROBOSQUE

Paquete completo al 16 de diciembre de 2026.

| Carpeta | Qué trae |
|---|---|
| `1_entregables` | Los documentos vigentes en Word y PDF: Análisis de necesidades, Propuesta de solución y Plan del MVP, más la Matriz de trazabilidad en Excel |
| `2_codigo_mvp` | El MVP programado en Node + React. Se corre con `iniciar.bat` o con `npm run instalar` y `npm run dev` (ver su README) |
| `3_generadores` | Los scripts que generan los documentos, los diagramas, el prototipo anterior y el Excel financiero |
| `4_fuentes_oficiales` | Los documentos de PROBOSQUE que se analizaron (reglas, convocatorias, manual, formatos, listados), el temario y la retroalimentación del profesor |
| `5_versiones_anteriores` | La versión de noviembre con el alcance viejo: proyecto integrador de la ventanilla y presupuestos. Sirve de base para las fases 4 a 6 |

## Cómo se generan los documentos

Todo sale de `3_generadores/v9`. Los scripts ya usan rutas relativas, así que corren desde cualquier carpeta. En este orden:

1. `python v9/datos.py` arma los problemas, necesidades, particularidades y módulos (`datos.json`).
2. `python v9/mvp.py` toma los 20 servicios y sus historias de `v9/servicios.py` (`servicios.json`) y arma el contenido del Plan del MVP.
3. `python v9/prop.py` y `python v9/analisis.py` arman el contenido de la Propuesta y del Análisis (`model_*.json`).
4. `python v9/decorar.py` les agrega portada, resúmenes y tarjetas (`model_*2.json`).
5. `python v9/cotejo.py` coteja cada evidencia citada contra su fuente (`cotejo.json`). Si alguna queda pendiente, termina con error.
6. `python v9/xlsx.py` arma la Matriz de trazabilidad, con las hojas Módulos, Servicios, Historias y Cotejo.
7. `node shared/build_docx2.js v9/model_an2.json salida.docx` convierte cada modelo a Word (antes, `npm install` en `3_generadores`).
8. El PDF se exporta desde Word, después de actualizar el índice.

Necesitan Python 3 con `openpyxl` y `Pillow`, Node, y `pdftotext` y `pandoc` para leer las fuentes.

## Formato de módulos, servicios e historias

Es el que pidió el profesor el 10 de diciembre:

- **Módulo:** ID, descripción, servicios, necesidades y meta.
- **Servicio:** algo que una persona puede hacer de principio a fin y que le deja un resultado. Su nombre empieza con un verbo. Lo que pasa por dentro (folio, plazos, cálculos) va como función del servicio. Son 20, y un servicio puede cubrir varias necesidades. El ID es el módulo y un número, por ejemplo `M2-S2`.
- **Historia:** una por servicio. «Como [rol], quiero [acción], considerando [lista de datos o documentos], a fin de que [objetivo]», con prioridad, puntos, iteración, pruebas de aceptación y origen.
- **Guardabosques** se describe aparte, con lo que cambia en cada servicio.
- **Funciones comunes** (usuarios, permisos, bitácora y acuses): no son servicios.

Los servicios, sus historias y lo que cambia en Guardabosques se editan en un solo lugar: `v9/servicios.py`. De ahí salen los tres documentos y la matriz.

## Cómo se coteja contra los documentos oficiales

Cada clave de evidencia (por ejemplo `PSAH-110`) tiene su cita, su numeral y su página. `cotejo.py` da uno de estos resultados:

- **Textual:** la cita aparece tal cual en el texto del PDF o Word oficial, y la página anotada es la correcta.
- **Por lectura:** la cita no sale idéntica al extraer el texto, casi siempre porque viene de una tabla o tiene un número de fracción en medio. Esas se revisaron leyendo la página, y están anotadas en `v9/cotejo_lectura.json` con lo que se revisó.
- **Dato contado:** cifra que contamos sobre los listados publicados.

Para comprobar una clave a mano: buscarla en la hoja Cotejo de la Matriz, abrir el archivo que indica en `4_fuentes_oficiales` e ir a la página.

## Mock-ups

Son capturas del MVP corriendo, con datos de ejemplo. El mismo script recorre los cuatro programas, de la convocatoria al cierre, y se detiene si un paso no funciona. Están en `3_generadores/mockups` y se vuelven a tomar con `node mockups/capturas.js`, con el MVP recién reiniciado y encendido con datos de ejemplo (`npm run reiniciar-datos`, `npm run build` y `DATOS_EJEMPLO=1 npm start` en `2_codigo_mvp`). El script usa el Edge instalado y no necesita paquetes.

El mapa de Delegaciones del MVP se genera con `python mapa/generar_mapa.py ruta/al/México.json`. El archivo de límites municipales se descarga una vez del repositorio PhantomInsights/mexico-geojson (`2023/states/México.json`, licencia MIT, datos de CONABIO/INEGI). El script comprueba que los 125 nombres coincidan con el catálogo de la convocatoria antes de escribir los trazos.

Los datos de la pantalla «Masa forestal» se bajan con `python masa_forestal/descargar.py ruta/al/México.json`: superficies por clase y año de MapBiomas México (CC-BY) y los mismos límites municipales, en latitud y longitud. Tarda unos diez minutos y comprueba que la pérdida y la ganancia cuadren con las superficies.

## Pendientes

- Lo que falta en el MVP está en el Plan, sección 1.5.
- Rehacer presupuestos, evaluación financiera y presentación con el alcance actual.
- Asignar los roles de XP entre los integrantes.
