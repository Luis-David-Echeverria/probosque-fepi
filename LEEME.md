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

Todo sale de `3_generadores/v9`. Los scripts ya usan rutas relativas, así que corren desde cualquier carpeta. En este orden:

1. `python v9/datos.py` arma los problemas, necesidades, particularidades y módulos (`datos.json`).
2. `python v9/mvp.py` define las historias de usuario (`hu.json`) y, a partir de ellas, los servicios de cada módulo (`servicios.json`). También arma el contenido del Plan del MVP.
3. `python v9/prop.py` y `python v9/analisis.py` arman el contenido de la Propuesta y del Análisis (`model_*.json`).
4. `python v9/decorar.py` les agrega portada, resúmenes y tarjetas (`model_*2.json`).
5. `python v9/cotejo.py` coteja cada evidencia citada contra su fuente (`cotejo.json`). Si alguna queda pendiente, termina con error.
6. `python v9/xlsx.py` arma la Matriz de trazabilidad, con las hojas Módulos, Servicios, Historias y Cotejo.
7. `node shared/build_docx2.js v9/model_an2.json salida.docx` convierte cada modelo a Word (antes, `npm install` en `3_generadores`).
8. El PDF se exporta desde Word, después de actualizar el índice.

Necesitan Python 3 con `openpyxl` y `Pillow`, Node, y `pdftotext` y `pandoc` para leer las fuentes.

## Formato de módulos, servicios e historias

Es el que acordó el equipo (mensaje de Tadeo):

- **Módulo:** ID, descripción, servicios, necesidades y meta.
- **Servicio:** lo que el módulo ofrece para cubrir una necesidad. Una necesidad se cubre con uno o más servicios, y cada servicio se implementa en una historia de usuario. Por eso hay un servicio por historia: 57 servicios para 38 necesidades. El ID es el módulo y un número, por ejemplo `M2-S4`.
- **Historia:** título, descripción (como, quiero, para) y origen. El origen dice el servicio, la necesidad y los documentos oficiales con sus claves de evidencia.
- Todo considera los seis programas.

La lógica está en `v9/servicios.py`.

## Cómo se coteja contra los documentos oficiales

Cada clave de evidencia (por ejemplo `PSAH-110`) tiene su cita, su numeral y su página. `cotejo.py` da uno de estos resultados:

- **Textual:** la cita aparece tal cual en el texto del PDF o Word oficial, y la página anotada es la correcta.
- **Por lectura:** la cita no sale idéntica al extraer el texto, casi siempre porque viene de una tabla o tiene un número de fracción en medio. Esas se revisaron leyendo la página, y están anotadas en `v9/cotejo_lectura.json` con lo que se revisó.
- **Dato contado:** cifra que contamos sobre los listados publicados.

Para comprobar una clave a mano: buscarla en la hoja Cotejo de la Matriz, abrir el archivo que indica en `4_fuentes_oficiales` e ir a la página.

## Mock-ups

Son capturas del MVP corriendo, con datos de ejemplo. Están en `3_generadores/mockups` y se vuelven a tomar con `node mockups/capturas.js`, con el MVP encendido (`npm run build` y `npm start` en `2_codigo_mvp`). El script usa el Edge instalado y no necesita paquetes.

El mapa de Delegaciones del MVP se genera con `python mapa/generar_mapa.py ruta/al/México.json`. El archivo de límites municipales se descarga una vez del repositorio PhantomInsights/mexico-geojson (`2023/states/México.json`, licencia MIT, datos de CONABIO/INEGI). El script comprueba que los 125 nombres coincidan con el catálogo de la convocatoria antes de escribir los trazos.

## Pendientes

- Completar el MVP: documentos escaneados (HU-16), Guardabosques (HU-22 y HU-23), proyecto técnico (HU-24), copiar parámetros (HU-26), Manejo Forestal (HU-27) y catálogo oficial de municipios.
- La calculadora de masa forestal está en el Plan del MVP (sección 1.2) como versión provisional, porque no sale de ningún documento oficial. Falta que el profesor defina su alcance.
- Rehacer presupuestos, evaluación financiera y presentación con el alcance actual.
- Poner nombres del equipo en las portadas y asignar los roles de XP.
