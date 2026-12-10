# Sistema de gestión de apoyos forestales de PROBOSQUE · MVP

El MVP cubre el flujo completo de un apoyo, de la solicitud en línea al cierre: **M1 Convocatorias**, **M2 Solicitudes y expedientes**, el dictamen con puntaje, la asignación según presupuesto, la lista de espera y los resultados, y después el contrato, las ministraciones, el informe final, la verificación, las bajas, los reintegros y el cierre. Cada paso deja un acuse con sello digital en el expediente. Incluye usuarios, permisos, bitácora y un tablero.
Implementa tres programas: PSAHEM, Capturando Carbono y Plantaciones Sustentables. Los otros tres están en el catálogo para las entregas siguientes.

## Cómo correrlo

Necesitas Node.js 20 o más reciente.

```
npm run instalar     # una sola vez
npm run dev          # API en http://localhost:3001 y web en http://localhost:5173
npm test             # 47 pruebas: reglas de negocio, aceptación, flujo completo, acuses y contraste de la interfaz
```

En Windows también puedes dar doble clic a `iniciar.bat`: instala, compila, abre el navegador y deja el sistema en http://localhost:3001.

Para verlo como quedaría instalado: `npm run build` y luego `npm start` (todo en http://localhost:3001).
Para borrar los datos y empezar de cero: `npm run reiniciar-datos`.
Para arrancar con 15 solicitudes ficticias ya recibidas, dictaminadas y con tres apoyos de Capturando Carbono en distintas etapas, define `DATOS_EJEMPLO=1` antes de `npm start` (en PowerShell: `$env:DATOS_EJEMPLO=1; npm start`). Solo se cargan si no hay solicitudes.

No hay que instalar base de datos. Se usa PostgreSQL embebido (PGlite) y los datos quedan en `server/datos`.

## Despliegue de demostración

El archivo `render.yaml` de la raíz del repositorio despliega el MVP en Render con el plan gratuito (New > Blueprint y elegir el repositorio). El servicio se duerme tras 15 minutos sin visitas: la primera carga tarda cerca de un minuto y los datos vuelven a los iniciales. Ahí se cargan los datos de ejemplo.

## Usuarios de demostración

Contraseña de todos: `probosque2026`

| Usuario | Perfil | Qué puede hacer |
|---|---|---|
| `ventanilla.toluca` | Ventanilla, Delegación Toluca | Recibir solicitudes de su Delegación, marcar documentos, avisar y turnar. De sus apoyos: notificar, registrar la firma, el pago recibido, el informe final y la verificación |
| `ventanilla.valle` | Ventanilla, Delegación Valle de Bravo | Lo mismo, en su Delegación |
| `ejecutora` | Instancia ejecutora | Ver el tablero y todas las solicitudes, configurar y publicar la convocatoria, asignar los apoyos, publicar resultados, resolver bajas y reintegros y reasignar a la lista de espera |
| `area.tecnica` | Área responsable del programa | Emitir el dictamen técnico: factibilidad, superficie factible y tabla de puntos. Generar el contrato y solicitar cada ministración |
| `juridica` | Unidad Jurídica | Emitir el dictamen jurídico |
| `finanzas` | Administración y Finanzas | Registrar la dispersión de cada ministración solicitada |
| `admin` | Sistemas | Crear usuarios y ver la bitácora |

La convocatoria 2026 cerró el 27 de marzo, así que el sistema arranca con fecha de trabajo 10 de marzo de 2026. Se cambia en Configuración.

## Qué hace

| Pantalla | Historias del plan |
|---|---|
| Convocatoria pública, con los documentos que pide cada caso | HU-19, HU-20 |
| Solicitud en línea: la persona llena su solicitud antes de ir y recibe una clave de pre-registro. El formulario se adapta al programa elegido y estima el apoyo y sus pagos | HU-58, HU-61 |
| Recepción en ventanilla con la clave de pre-registro, sin volver a capturar | HU-59 |
| Consulta por folio o por clave de pre-registro, sin datos personales | HU-15, HU-58 |
| Calculadora de masa forestal (sus funciones están en el Plan del MVP, sección 1.2) | HU-61 |
| Nueva solicitud en el orden del formato FO-PB-501A | HU-04 a HU-09, HU-18, HU-21 |
| Bandeja ordenada por fecha límite | HU-12, HU-13 |
| Detalle: documentos, acuse o comprobante imprimible con sello digital, expediente con la línea de acuses, avisos y turno | HU-07, HU-09, HU-14, HU-17, HU-56, HU-60 |
| Configuración: fechas, plazo, días inhábiles, conceptos y montos | HU-01, HU-02, HU-03, HU-25 |
| Dictaminación: dictamen técnico con la tabla de puntos y dictamen jurídico, por separado | HU-28, HU-30, HU-31 |
| Asignación de apoyos según presupuesto, con lista de espera y acuerdo del comité | HU-32, HU-34, HU-35 |
| Resultados públicos por folio, con totales calculados de los mismos registros | HU-36 |
| Apoyos aprobados: etapa de cada apoyo, a quién le toca el siguiente paso, contrato, firma, ministraciones, informe final, verificación, bajas y reintegros | HU-39 a HU-46, HU-53 |
| Verificar un acuse con su código, sin datos personales | HU-60 |
| Tablero de la instancia ejecutora, con el avance de los apoyos | HU-55, HU-56 |
| Usuarios y bitácora | HU-10, HU-11 |

## Reglas de negocio

Están en `server/src/reglas.js`, cada una con la clave de evidencia del Análisis de necesidades, y se prueban en `server/test/reglas.test.js` y `server/test/seguimiento.test.js`.

| Regla | Fuente |
|---|---|
| Cinco días hábiles para completar documentos, sin pasar del cierre | CONV-085, CONV-086, CONV-091 |
| Solicitud desechada si no se completa a tiempo | CONV-087 |
| Solo recibe la Delegación del municipio del predio | CONV-076, CONV-078 |
| Folio: PB + año + Delegación + consecutivo | LST-021 |
| Lista de documentos según programa y tipo de persona | FORM-009 |
| Refrendo con documentación vigente: solo la CURP | FORM-012 |
| Calculadora: densidad, cobertura, límites de superficie y montos | CONV-033 a CONV-057, CC-028 |
| Puntaje de PSAHEM con la tabla de sus reglas de operación (máximo 100) | PSAH-032 a PSAH-035 |
| Asignación del puntaje más alto hacia abajo; en empate, fecha de registro | PSAH-036, PSAH-037, CC-081, PLAN-063 |
| Sin tabla de puntos publicada, orden de recepción | PSAH-021, CC-039, PLAN-064 |
| Ministraciones: 70% tras la firma y 30% con informe final y verificación; pago único en Capturando Carbono hasta 5 ha | PSAH-022 a PSAH-024, CC-018, CC-020, CC-021, PLAN-011, PLAN-012 |
| Diez días hábiles para firmar el contrato; vencido, es causa de baja | CC-105, PLAN-089, PSAH-120 |
| Sin contrato firmado no hay pago; sin minuta firmada la verificación no libera el segundo | PSAH-158, CC-155, PLAN-122, PSAH-024, PLAN-035 |
| Menos de 70% de la superficie verificada: sin segundo pago y con reintegro; entre 70 y 100%, parte proporcional | CC-116, PLAN-091, PSAH-126, CC-022, PLAN-012 |
| Lo liberado se reasigna a la lista de espera con acuerdo del comité | PSAH-127, CC-117, PLAN-096 |

## Qué cambia respecto al trámite en papel

La persona ya no se entera en la ventanilla de lo que le falta. Llena su solicitud en línea, el sistema le dice qué Delegación le toca, revisa la superficie del concepto y arma su lista de documentos. Con su clave de pre-registro (por ejemplo `PRE-7K4M2Q`) la ventanilla trae los datos, coteja los originales y recibe. La entrega en persona se mantiene porque la convocatoria la pide (CONV-076).

Después de la aprobación, el sistema lleva cada apoyo por sus etapas y dice a quién le toca el siguiente paso; nadie puede dar el paso de otro ni saltarse uno.

## Acuses con sello digital

Cada paso del trámite guarda un acuse en el expediente y le calcula un código, por ejemplo `AC-7K4M-2QXD`, con una llave que solo tiene el servidor (`server/src/constancias.js`). Cada acuse incluye la huella del anterior del mismo expediente. En «Verificar acuse» cualquiera escribe el código: si el contenido guardado ya no coincide con su sello, sale como alterado. El acuse no muestra nombre, CURP ni datos del predio.

El sello sustituye al sello de goma y a la firma de quien recibe en el acuse y el comprobante. No sustituye la firma de la persona en el Contrato de Adhesión ni la minuta de verificación. Es propuesta nuestra: ningún documento oficial describe un sello electrónico para estos programas, y no es una firma electrónica avanzada. La llave se guarda en la base de datos o en la variable `SELLO`.

## Línea visual y accesibilidad

La interfaz usa la línea visual «bosque de oyamel»: verde oyamel para actuar, musgo para resaltar, corteza para lo secundario, papel de fondo, azul de agua para informar, resina para avisos y rojo madroño para errores. Los colores están en `client/src/estilos.css`.

La guía de accesibilidad es WCAG 2.2 nivel AA. `server/test/contraste.test.js` lee la paleta y falla si un texto baja de 4.5 a 1 o un borde de 3 a 1. La tabla completa de criterios revisados está en el Plan del MVP, sección 3.9. No se ha probado con lector de pantalla.

## Pendientes y supuestos

- **Catálogo de municipios por Delegación:** es el de la Convocatoria 2026, Base CUARTA: 125 municipios en 9 Delegaciones, con el domicilio y el teléfono de cada oficina (`server/src/semilla.js`).
- **Mapa de Delegaciones:** la convocatoria pública lo dibuja en SVG, sin librerías ni conexión a servicios de mapas. Los trazos están en `client/src/datos/mapaMunicipios.json` y se generan con `3_generadores/mapa/generar_mapa.py` a partir de los límites municipales de CONABIO/INEGI publicados en el repositorio PhantomInsights/mexico-geojson (licencia MIT, archivo `2023/states/México.json`). El color de cada municipio sale del catálogo del servidor, no del archivo de trazos.
- **Cierre de Plantaciones:** usamos el mismo 27 de marzo de PSAHEM y Capturando Carbono; por confirmar.
- **Tabla de puntos:** solo las reglas de PSAHEM la publican. Las de Capturando Carbono y Plantaciones hablan de puntaje pero no traen tabla, así que ahí el orden es el de recepción. En PSAHEM, la tabla no dice cuántos puntos tiene un predio fuera de un Área Natural Protegida: lo dejamos en 0.
- **Corte de la asignación:** cuando el presupuesto no alcanza para una solicitud, esa y las que siguen en el orden pasan a la lista de espera. Las reglas no dicen si se puede saltar a una más chica; no saltamos.
- **Plazo desde el día hábil siguiente a la recepción** y **consecutivo de tres dígitos:** son lecturas nuestras.
- **Lecturas nuestras del flujo posterior a la aprobación:** las reglas de PSAHEM no dan el número de días para firmar y usamos los diez de los otros dos programas; la parte proporcional del segundo pago se calcula como apoyo por porcentaje verificado menos lo ya pagado.
- **Adelanto de las entregas 2, 3 y 4:** lo que ya hace cada historia y lo que le falta está en el Plan del MVP, sección 1.3. En resumen: el contrato se registra con su número pero no se genera como documento (HU-40), el informe final lo registra la Delegación y no la persona en línea (HU-45), la verificación no guarda fotos ni ubicación (HU-46), no hay aviso por correo del pago (HU-43), el motivo de rechazo es texto libre (HU-32), la tabla de puntos no se edita en pantalla (HU-28), el dictamen jurídico no cruza el listado de incumplidos (HU-31) y el expediente no se descarga en un solo archivo (HU-56).
- No están la visita de campo con polígono (HU-29), las sesiones del comité (HU-33), el padrón (HU-37), la entrega de planta (HU-47) ni el listado único de incumplidos (HU-54).
- Faltan del MVP: adjuntar documentos escaneados (HU-16), Guardabosques (HU-22, HU-23), proyecto técnico (HU-24), copiar parámetros (HU-26) y Manejo Forestal (HU-27).

## Estructura

```
server/src/reglas.js    reglas de negocio puras
server/src/semilla.js   datos iniciales de la convocatoria 2026
server/src/db.js        esquema y carga inicial
server/src/app.js       API
server/src/seguimiento.js  contrato, pagos, verificación, bajas y cierre
server/src/constancias.js  acuses con sello digital
server/test/            pruebas
client/src/pages/       pantallas
```
