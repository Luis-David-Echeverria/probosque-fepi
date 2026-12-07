# Proyecto FEPI · PROBOSQUE

Paquete completo al 7 de diciembre de 2026.

| Carpeta | Qué trae |
|---|---|
| `1_entregables` | Los documentos vigentes en Word y PDF: Análisis de necesidades, Propuesta de solución y Plan del MVP, más la Matriz de trazabilidad en Excel |
| `2_codigo_mvp` | El MVP programado en Node + React. Se corre con `iniciar.bat` o con `npm run instalar` y `npm run dev` (ver su README) |
| `3_generadores` | Los scripts que generan los documentos, los diagramas, el prototipo anterior y el Excel financiero |
| `4_fuentes_oficiales` | Los documentos de PROBOSQUE que se analizaron (reglas, convocatorias, manual, formatos, listados), el temario y la retroalimentación del profesor |
| `5_versiones_anteriores` | La versión de noviembre con el alcance viejo: proyecto integrador de la ventanilla y presupuestos. Sirve de base para las fases 4 a 6 |

## Cómo se generan los documentos

Todo sale de `3_generadores/v9`, en este orden:

1. `datos.py` arma los problemas, necesidades, particularidades, módulos y funciones (`datos.json`).
2. `analisis.py`, `prop.py` y `mvp.py` arman el contenido de cada documento (`model_*.json`). `mvp.py` también define las historias de usuario.
3. `decorar.py` les agrega portada, resúmenes y tarjetas (`model_*2.json`).
4. `shared/build_docx2.js` convierte cada modelo a Word: `node build_docx2.js modelo.json salida.docx` (necesita el paquete npm `docx`).
5. `shared/pdf_con_indice.py` exporta a PDF con LibreOffice y llena el índice.
6. `xlsx.py` arma la Matriz de trazabilidad.

`datos.py` parte de versiones anteriores (`v4/model.json`, `v6/analisis.py`, `v7/analisis.py`, `v8/prop2.py`), por eso van incluidas. `shared/base.py` lee la base de evidencias de `6cd83c60-PROBOSQUE_matriz_trazabilidad.xlsx` y coteja cada cita contra los PDF de `4_fuentes_oficiales`.

**Ojo con las rutas.** Los scripts se escribieron en una sesión en la nube y traen rutas fijas al inicio: la variable `S` (carpeta de trabajo, equivale a `3_generadores`) y, en `shared/base.py`, la variable `A` (equivale a `4_fuentes_oficiales`). Hay que cambiarlas a las rutas de tu máquina antes de correrlos. Usan Python 3 con `openpyxl` y `Pillow`, y `pdftotext` y `pandoc` para leer las fuentes.

## Pendientes

- Pasar los documentos al formato que pidió Tadeo: módulos con ID, descripción, servicios, necesidades y meta; historias con título, descripción y origen; mock-ups a partir de las historias.
- Actualizar el Plan del MVP, que todavía dice Django, a Node + React.
- Completar el MVP: documentos escaneados, Guardabosques, proyecto técnico, Manejo Forestal y catálogo oficial de municipios.
- Rehacer presupuestos, evaluación financiera y presentación con el alcance actual.
- Poner nombres del equipo en las portadas.
