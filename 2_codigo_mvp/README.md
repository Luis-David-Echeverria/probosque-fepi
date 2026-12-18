# Sistema de gestión de apoyos forestales de PROBOSQUE · MVP

El MVP lleva un apoyo forestal de principio a fin: cada programa publica su convocatoria, la persona llena su solicitud en línea con sus documentos, la Delegación los valida y visita el predio, se dictamina, sesiona el comité, se publican los resultados, se firma el contrato, se paga, se verifica y se cierra. Cada paso deja un acuse con sello digital en el expediente.

Son 20 servicios en siete módulos, para cuatro programas: PSAHEM, Capturando Carbono, Plantaciones Sustentables y el Programa Estatal de Guardabosques. Restauración Hidrológico-Forestal y Manejo Forestal Sustentable están en el catálogo, pero no reciben solicitudes.

![Solicitud guardada](../3_generadores/mockups/m05_preregistro.png)

## Cómo correrlo

Necesitas Node.js 20 o más reciente.

```
npm run instalar     # una sola vez
npm run dev          # API en http://localhost:3001 y web en http://localhost:5173
npm test             # 71 pruebas: reglas de negocio, flujo completo de los cuatro programas, permisos, acuses y contraste
```

En Windows también puedes dar doble clic a `iniciar.bat`: instala, compila, abre el navegador y deja el sistema en http://localhost:3001.

Para verlo como quedaría instalado: `npm run build` y luego `npm start` (todo en http://localhost:3001).
Para borrar los datos y empezar de cero: `npm run reiniciar-datos`.
Para arrancar con datos ficticios (un ejercicio 2025 ya cerrado y las solicitudes de 2026 en distintas etapas), define `DATOS_EJEMPLO=1` antes de `npm start` (en PowerShell: `$env:DATOS_EJEMPLO=1; npm start`). Solo se cargan si no hay solicitudes.

No hay que instalar base de datos. Se usa PostgreSQL embebido (PGlite) y los datos quedan en `server/datos`.

## Despliegue de demostración

El archivo `render.yaml` de la raíz del repositorio despliega el MVP en Render con el plan gratuito (New > Blueprint y elegir el repositorio). El servicio se duerme tras 15 minutos sin visitas: la primera carga tarda cerca de un minuto y los datos vuelven a los iniciales. Ahí se cargan los datos de ejemplo.

## Usuarios de demostración

Contraseña de todos: `probosque2026`

| Usuario | Perfil | Qué puede hacer |
|---|---|---|
| `ventanilla.toluca`, `.naucalpan`, `.texcoco`, `.tejupilco`, `.atlacomulco`, `.coatepec`, `.valle`, `.amecameca`, `.jilotepec` | Oficina receptora de cada Delegación | Validar los documentos y turnar las solicitudes, registrar la visita, la firma del contrato, la entrega de planta, los informes y la verificación. Solo ve su Delegación |
| `tecnico.toluca`, `tecnico2.toluca`, `tecnico.naucalpan`… uno por Delegación | Técnico de campo | Registrar las visitas en campo que se le asignan, en el orden en que se turnaron |
| `ejecutora` | Instancia ejecutora | Crear y publicar las convocatorias, emitir el listado preliminar, llevar el comité, publicar resultados, resolver bajas y emitir el informe anual |
| `area.tecnica` | Área responsable del programa | Emitir el dictamen técnico, generar el contrato, solicitar las ministraciones y emitir el vale de planta |
| `juridica` | Unidad Jurídica | Emitir el dictamen jurídico |
| `finanzas` | Administración y Finanzas | Dispersar los pagos solicitados, uno por uno o en una nómina |
| (la crea cada persona) | Solicitante | Ver sus solicitudes, su contrato y sus pagos, dejar la muestra de su firma y enviar su informe final |
| `admin` | Sistemas | Crear usuarios y ver la bitácora |

El sistema trabaja con la fecha de hoy. Las convocatorias 2026 de PSAHEM, Capturando Carbono y Plantaciones ya cerraron; para recibir solicitudes se crea una segunda convocatoria, como permite la Base SÉPTIMA. La de Guardabosques recibe todo el año.

## Recorrido completo

El paso a paso con los datos que se capturan está en `GUION_DEMO.md`. En resumen:

1. Con `ejecutora`, en «Convocatorias», crea la de un programa, adjunta su documento y publícala.
2. Sin entrar, abre el programa, llena la solicitud, adjunta los documentos y guarda la clave.
3. Con la ventanilla de la Delegación que te indicó, trae los datos con la clave, recibe, valida cada documento y turna.
4. Con el técnico de campo de esa Delegación, en «Visitas», registra la visita con el polígono del predio. Guardabosques no la lleva.
5. Con `area.tecnica`, emite el dictamen técnico. Con `juridica`, el jurídico.
6. Con `ejecutora`, cierra la recepción (PSAHEM y Capturando Carbono lo piden). En «Comité», emite el listado preliminar, convoca la sesión, regístrala con su presupuesto, adjunta el acta firmada y publica los resultados.
7. En «Apoyos», cada perfil ve el paso que le toca: contrato (`area.tecnica`), firma (ventanilla), pago (`area.tecnica` lo solicita y `finanzas` lo dispersa, también por lote en «Nómina»), informe, verificación y cierre.
8. Con `ejecutora`, en «Informe», emite el informe anual.

El recorrido de los cuatro programas también corre solo, en las pantallas, con `node ../3_generadores/mockups/capturas.js` y el sistema encendido con datos de ejemplo. Se detiene si algún paso no funciona.

## Servicios e historias

Cada servicio se construye con una historia de usuario. Están completas en el Plan del MVP, sección 4.

| Servicio | Historia | Pantalla |
|---|---|---|
| M1-S1 Crear la convocatoria | HU-01 | Convocatorias |
| M1-S2 Publicar la convocatoria | HU-02 | Convocatorias |
| M1-S3 Consultar la convocatoria | HU-03 | Programas y Convocatoria (públicas) |
| M2-S1 Capturar la solicitud | HU-04 | Solicitud en línea (pública) |
| M2-S2 Revisar la solicitud | HU-05 | Solicitudes |
| M2-S3 Consultar la solicitud | HU-06 | Consultar folio (pública) |
| M3-S1 Registrar la visita en campo | HU-07 | Detalle de la solicitud |
| M3-S2 Emitir el dictamen técnico | HU-08 | Dictaminación y Calculadora |
| M3-S3 Emitir el dictamen jurídico | HU-09 | Dictaminación |
| M3-S4 Emitir el listado preliminar | HU-10 | Comité |
| M4-S1 Sesionar con el comité | HU-11 | Comité |
| M4-S2 Generar las listas según el presupuesto | HU-12 | Comité |
| M4-S3 Publicar los resultados y el padrón | HU-13 | Resultados (pública) y Padrón |
| M5-S1 Formalizar el contrato | HU-14 | Apoyos |
| M5-S2 Solicitar la ministración | HU-15 | Apoyos |
| M5-S3 Dispersar el pago | HU-16 | Apoyos |
| M6-S1 Comprobar y verificar las actividades | HU-17 | Apoyos |
| M6-S2 Entregar la planta (Plantaciones Sustentables) | HU-18 | Apoyos |
| M7-S1 Resolver las bajas y los reintegros | HU-19 | Apoyos |
| M7-S2 Emitir el informe anual | HU-20 | Informe y Tablero |

Los usuarios, los permisos, la bitácora y los acuses son funciones comunes a todos.

## Reglas de negocio

Están en `server/src/reglas.js`, cada una con la clave de evidencia del Análisis de necesidades, y se prueban en `server/test`. La lista completa (RN-1 a RN-20) está en el Plan del MVP, sección 3.3.

| Regla | Fuente |
|---|---|
| Cinco días hábiles para completar documentos, sin pasar del cierre | CONV-085, CONV-086, CONV-091 |
| Cada documento es válido o inválido con su motivo; con uno inválido la solicitud no se turna | CONV-083 a CONV-085 |
| Solicitud desechada si no se completa a tiempo | CONV-087 |
| Solo recibe la Delegación del municipio del predio | CONV-076, CONV-078 |
| Folio: PB + año + Delegación + consecutivo | LST-021 |
| Lista de documentos según programa y tipo de persona | FORM-009 |
| Refrendo con documentación vigente: solo la CURP | FORM-012 |
| Calculadora: densidad, cobertura, límites de superficie y montos | CONV-033 a CONV-057, CC-028 |
| Puntaje de PSAHEM con la tabla de sus reglas de operación (máximo 100) | PSAH-032 a PSAH-035 |
| Asignación del puntaje más alto hacia abajo; en empate, fecha de registro | PSAH-036, PSAH-037, CC-081, PLAN-063 |
| Votos: uno por integrante presente; en empate decide la Presidencia | CC-131, PLAN-107, PEGR-094 |
| El dictamen es favorable solo si todos los puntos se cumplen | PSAH-146, PSAH-169 |
| Ministraciones: 70% tras la firma y 30% con informe final y verificación; pago único en Capturando Carbono hasta 5 ha | PSAH-022 a PSAH-024, CC-018, CC-020, CC-021, PLAN-011, PLAN-012 |
| Diez días hábiles para firmar el contrato; vencido, es causa de baja | CC-105, PLAN-089, PSAH-120 |
| Sin contrato firmado no hay pago; sin minuta firmada la verificación no libera el segundo | PSAH-158, CC-155, PLAN-122, PSAH-024, PLAN-035 |
| Menos de 70% de la superficie verificada: sin segundo pago y con reintegro; entre 70 y 100%, parte proporcional | CC-116, PLAN-091, PSAH-126, CC-022, PLAN-012 |
| Lo liberado se reasigna a la lista de espera con acuerdo del comité | PSAH-127, CC-117, PLAN-096 |

## Acuses con sello digital

Cada paso del trámite guarda un acuse en el expediente y le calcula un código, por ejemplo `AC-7K4M-2QXD`, con una llave que solo tiene el servidor (`server/src/constancias.js`). Cada acuse incluye la huella del anterior del mismo expediente. En «Verificar acuse» cualquiera escribe el código: si el contenido guardado ya no coincide con su sello, sale como alterado. El acuse no muestra nombre, CURP ni datos del predio.

El sello sustituye al sello de goma y a la firma de quien recibe en el acuse y el comprobante. No sustituye la firma de la persona en el Contrato de Adhesión ni la minuta de verificación. Es propuesta nuestra: ningún documento oficial describe un sello electrónico para estos programas, y no es una firma electrónica avanzada. La llave se guarda en la base de datos o en la variable `SELLO`.

## Documentos en PDF, visitas, cuenta y nómina

Cinco cosas que pidió la revisión del 17 de diciembre de 2026:

- **Documentos del expediente en PDF.** El dictamen técnico, el dictamen jurídico y el Contrato de Adhesión se arman con lo ya registrado y llevan el código del acuse de ese paso. El contrato incluye las actividades comprometidas, que salen de las reglas de operación de cada programa (`ACTIVIDADES` en `server/src/semilla.js`). El PDF lo escribe un generador propio, sin dependencias (`server/src/pdf.js`). **La redacción de los tres formatos es nuestra:** los documentos oficiales no traen su plantilla.
- **Polígono sobre el satélite.** Los vértices de la visita, en UTM zona 14 norte, se convierten a latitud y longitud y se dibujan con Leaflet sobre la imagen de satélite de Esri. Si la superficie del polígono difiere más de 10% de la superficie medida, sale un aviso en la visita, en el expediente y en el dictamen técnico. **El 10% es decisión nuestra:** las reglas no fijan una tolerancia. La imagen de fondo necesita internet; sin ella queda el polígono.
- **Técnico de campo.** Al turnar un expediente, la visita se asigna al técnico de esa Delegación con menos visitas pendientes. Cada técnico ve solo las suyas y las registra en el orden en que se turnaron. La ventanilla solo registra la visita si el expediente no tiene técnico. **El reparto y el orden son decisión nuestra:** las reglas dicen que la visita la hace la Delegación, no cómo se reparte.
- **Cuenta de la persona solicitante.** Se crea con un folio propio y la CURP o la clave del pre-registro. Muestra sus solicitudes con sus pasos, el contrato en PDF, los pagos y los acuses; guarda la muestra de su firma, que se dibuja en el contrato una vez firmado, y recibe el informe final en línea. La Delegación sigue dando el paso de recibir el informe y de registrar la firma presencial: la muestra no sustituye a la firma.
- **Nómina.** Finanzas elige los pagos ya solicitados y los dispersa en un lote, con su número y su PDF. Cada pago conserva su acuse y sus reglas: PSAHEM con cheque y los demás por transferencia.

## Masa forestal

La pantalla pública «Masa forestal» sigue el modelo de Geobosques, la plataforma del Ministerio del Ambiente del Perú: se elige el estado o un municipio y dos años, y muestra el bosque de cada año, la pérdida y la ganancia anual, el cambio entre las dos fechas y la cobertura y uso del suelo. El mapa (Leaflet) colorea los 125 municipios por bosque, por pérdida o por cambio neto, y puede encimar el bosque del año final.

- **Datos:** MapBiomas México, Colección 1.1 (licencia CC-BY), de 1985 a 2025 y a 30 m. Están guardados en `server/masa/masaForestal.json`, así que la pantalla no depende de MapBiomas para dar cifras. Se actualizan con `python 3_generadores/masa_forestal/descargar.py ruta/al/México.json`.
- **Bosque:** suma de las clases bosque templado, bosque tropical seco, bosque tropical húmedo y manglar. La pérdida de un año es lo que pasó de bosque a otra clase respecto del año anterior; la ganancia, lo contrario.
- **Límite conocido:** MapBiomas no reporta los cambios entre bosque y «Hielo y nieve», así que en la alta montaña (Tlalmanalco, Amecameca, Atlautla, Toluca) la pérdida de un año puede quedar por debajo del cambio de superficie; la diferencia nunca pasa del 1 % del municipio y el script de descarga lo comprueba.
- **Con conexión:** el fondo del mapa (OpenStreetMap o imagen de satélite de Esri) y la capa de bosque de MapBiomas se piden a sus servicios. Sin conexión quedan los municipios coloreados, las cifras y las gráficas.
- **Alcance:** son cifras de cartografía satelital, sirven para ver la tendencia y no sustituyen la medición en campo. Elegir MapBiomas como equivalente mexicano de Geobosques es decisión nuestra: PROBOSQUE no publica una serie anual por municipio.
- La «Calculadora» del área responsable se conserva: revisa los criterios de un predio y estima su apoyo, y la usa el dictamen.

## Línea visual y accesibilidad

La interfaz usa la línea visual «bosque de oyamel»: verde oyamel para actuar, musgo para resaltar, corteza para lo secundario, papel de fondo, azul de agua para informar, resina para avisos y rojo madroño para errores. Los colores están en `client/src/estilos.css`.

La guía de accesibilidad es WCAG 2.2 nivel AA. `server/test/contraste.test.js` lee la paleta y falla si un texto baja de 4.5 a 1 o un borde de 3 a 1. La tabla completa de criterios revisados está en el Plan del MVP, sección 3.9. No se ha probado con lector de pantalla.

## Pendientes y supuestos

- **Catálogo de municipios por Delegación:** es el de la Convocatoria 2026, Base CUARTA: 125 municipios en 9 Delegaciones, con el domicilio y el teléfono de cada oficina (`server/src/semilla.js`).
- **Mapa de Delegaciones:** la convocatoria pública lo dibuja en SVG, sin librerías ni conexión a servicios de mapas. Los trazos están en `client/src/datos/mapaMunicipios.json` y se generan con `3_generadores/mapa/generar_mapa.py` a partir de los límites municipales de CONABIO/INEGI publicados en el repositorio PhantomInsights/mexico-geojson (licencia MIT, archivo `2023/states/México.json`). El color de cada municipio sale del catálogo del servidor, no del archivo de trazos.
- **Cierre de Plantaciones:** usamos el mismo 27 de marzo de PSAHEM y Capturando Carbono; por confirmar.
- **Criterios de prioridad:** las reglas de PSAHEM y Guardabosques dicen cuánto vale cada uno. Las de Capturando Carbono y Plantaciones dan los criterios pero no los puntos: damos uno por cada criterio que se cumple. En PSAHEM, la tabla no dice cuántos puntos tiene un predio fuera de un Área Natural Protegida: lo dejamos en 0.
- **Días hábiles:** no cuentan sábados, domingos ni los días de descanso obligatorio de la Ley Federal del Trabajo. No incluimos el calendario propio del Gobierno del Estado.
- **Revisión tardía:** si la Delegación encuentra un documento inválido cuando el plazo ya pasó, la persona tiene cinco días hábiles desde el aviso.
- **Invitación a la sesión:** se captura la fecha en que se envió y de ahí se cuentan los días de anticipación.
- **Corte de la asignación:** cuando el presupuesto no alcanza para una solicitud, esa y las que siguen en el orden pasan a la lista de espera. Las reglas no dicen si se puede saltar a una más chica; no saltamos.
- **Plazo desde el día hábil siguiente a la recepción** y **consecutivo de tres dígitos:** son lecturas nuestras.
- **Lecturas nuestras del flujo posterior a la aprobación:** las reglas de PSAHEM no dan el número de días para firmar y usamos los diez de los otros dos programas; la parte proporcional del segundo pago se calcula como apoyo por porcentaje verificado menos lo ya pagado.
- **Visita en Guardabosques:** sus reglas no describen una visita antes del dictamen, así que el sistema no la pide. Es lectura nuestra.
- **Orden del día de la sesión:** el texto que se propone es nuestro y se puede cambiar al convocar.

Lo que no hace el MVP (Plan del MVP, sección 1.5):

- Restauración Hidrológico-Forestal y Manejo Forestal Sustentable, con su proyecto técnico y sus prestadores de servicios.
- Descargar el expediente en un solo archivo: cada documento se abre por separado.
- Mandar correos: los avisos se registran y la persona los ve con su folio.
- Guardar fotos, ubicación o sobrevivencia de la planta en la verificación.
- Suspender un apoyo por un tiempo: solo se resuelven bajas.
- En Guardabosques, la capacitación, la credencial y el contenido de los reportes mensuales.
- Registrar quejas y denuncias.

## Estructura

```
server/src/reglas.js          reglas de negocio puras
server/src/semilla.js         datos iniciales de la convocatoria 2026
server/src/ejemplo.js         datos ficticios de demostración
server/src/db.js              esquema y carga inicial
server/src/app.js             API: sesiones, permisos y usuarios
server/src/convocatorias.js   crear, publicar, corregir y cerrar las convocatorias
server/src/solicitudes.js     solicitud en línea, recepción, validación, consulta por folio, visitas asignadas y cuenta de la persona solicitante
server/src/archivos.js        documentos adjuntos
server/oficiales/             convocatorias, reglas y formatos que se publican
server/src/dictaminacion.js   visita y dictámenes
server/src/geo.js             polígono del predio: UTM a latitud y longitud, superficie y aviso
server/src/documentos.js      dictámenes, contrato y nómina en PDF
server/src/pdf.js             generador de PDF propio
server/src/comite.js          listado preliminar, sesión, listas y resultados
server/src/masaForestal.js    bosque, pérdida y ganancia por municipio y por año
server/masa/                  superficies de MapBiomas México ya descargadas
server/src/seguimiento.js     contrato, pagos, nómina, planta, verificación, bajas y cierre
server/src/informes.js        padrón, informe anual y tablero
server/src/constancias.js     acuses con sello digital
server/test/                  pruebas
client/src/pages/             pantallas
```
