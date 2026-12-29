# Guion de la demo para el profe

Página: **https://probosque-mvp.onrender.com**

Se sigue **un programa completo**, de crear su convocatoria a cerrar su apoyo. Los otros tres se hacen igual y solo cambia lo que dice la sección 4. Si el profe pide otro programa, se repiten los mismos pasos con esa tabla a la mano.

## 1. Cuentas

La contraseña es la misma para todas: `probosque2026`

| Usuario | Quién es | Se usa para |
|---|---|---|
| (sin entrar) | La persona solicitante | Ver convocatorias, llenar la solicitud, corregir documentos, consultar el folio |
| `ejecutora` | Instancia ejecutora | Convocatorias, comité, resultados, bajas e informe |
| `ventanilla.texcoco` | Delegación Texcoco | Validar documentos, turnar, firmar y verificar |
| `tecnico.texcoco` | Técnico de campo de Texcoco | Registrar la visita en campo que se le asignó |
| `area.tecnica` | Área responsable del programa | Dictamen técnico, calculadora, contrato y solicitud de pagos |
| `juridica` | Unidad Jurídica | Dictamen jurídico |
| `finanzas` | Administración y Finanzas | Pagos y nómina |
| `ventanilla.toluca` | Delegación Toluca | Solo para el ejemplo rápido de la sección 5 |

Hay una ventanilla por Delegación: `toluca`, `naucalpan`, `texcoco`, `tejupilco`, `atlacomulco`, `coatepec`, `valle`, `amecameca` y `jilotepec`. Hay un técnico de campo por Delegación, con los mismos nombres: `tecnico.toluca`, `tecnico.texcoco`… Toluca tiene además `tecnico2.toluca`. También está `admin`, que crea usuarios y ve la bitácora.

La persona solicitante puede crear su propia cuenta en **Entrar → «Crear mi cuenta de solicitante»**, con su folio y su CURP o su clave de pre-registro.

## 2. Antes de empezar

**Todos usamos la misma página y los mismos datos.** Pónganse de acuerdo para no practicar al mismo tiempo.

1. **Tengan a la mano un PDF cualquiera de menos de 5 MB.** Se usa para todos los documentos que hay que adjuntar. No suban documentos reales.
2. **Dejen la página sin usar al menos 15 minutos antes de la demo.** Así se duerme y vuelve a los datos iniciales.
3. Ábranla unos minutos antes. La primera carga tarda cerca de un minuto.
4. Abran **una pestaña por cuenta** (con Ctrl + T, sin duplicar) y entren en cada una. Cada pestaña guarda su propia sesión:
   - Pestaña 1: sin entrar
   - Pestaña 2: `ejecutora`
   - Pestaña 3: `ventanilla.texcoco`
   - Pestaña 4: `area.tecnica`
   - Pestaña 5: `juridica`
   - Pestaña 6: `finanzas`
   - Pestaña 7: `tecnico.texcoco`
5. **Al cambiar de pestaña, recarguen con F5** para ver lo que hizo la anterior.
6. Ya empezada la demo, no la dejen 15 minutos sin tocar, porque se reinicia y se pierde el avance.

## 3. La demo: Capturando Carbono de principio a fin

### Para abrir

> «PROBOSQUE entrega apoyos para cuidar los bosques del Estado de México. Cada programa tiene su propia convocatoria, sus requisitos y su comité. Vamos a seguir uno desde que se publica hasta que se cierra el apoyo.»

Enseñen la portada en la pestaña 1: los cuatro programas, cada uno con su color.

### Paso 1. Crear y publicar la convocatoria
**Pestaña 2, `ejecutora` → Convocatorias → «Crear convocatoria»** · M1-S1 y M1-S2

1. Elige **Capturando Carbono**. Es lo primero que se pide y solo se puede elegir uno.
2. Se llenan solos el título, la semblanza, las reglas de operación y los formatos. La fecha de inicio es hoy y no deja poner una pasada.
3. En «Convocatoria», adjunta tu PDF.
4. «Publicar convocatoria».

> «Cada convocatoria es de un solo programa, así que no se pisa con las demás. No lleva montos por capturar. Ya publicada no se puede editar: cualquier corrección se hace con una fe de erratas.»

### Paso 2. Consultar la convocatoria
**Pestaña 1 → Programas → Capturando Carbono** · M1-S3

Abre la convocatoria nueva. Enseña las fechas, los documentos para descargar y los documentos que se piden.

> «Cualquiera la consulta sin cuenta.»

### Paso 3. Capturar la solicitud
**Pestaña 1 → en la misma convocatoria, «Llenar mi solicitud»** · M2-S1

| Campo | Dato |
|---|---|
| Nombre / Apellido paterno / Apellido materno | `Ana` / `Ejemplo` / `Arriaga` |
| CURP | `EEAA850315MMCJRN01` |
| Correo electrónico | `ana@example.com` |
| Segunda persona beneficiaria | `Diana` / `Ejemplo` / `Durán` |
| Grupos | Marca **dos**, para enseñar que se puede más de uno |
| Nombre del predio | `Paraje de ejemplo` |
| Municipio | Texcoco |
| Superficie | `11` |

En «Documentos», adjunta tu PDF en cada campo. «Guardar mi solicitud» y **copia la clave** que empieza con `PRE-`.

> «Cada documento tiene su propio campo. Con el municipio se sabe qué Delegación le toca y con la superficie, el apoyo estimado: $22,000.»

### Paso 4. Validar los documentos
**Pestaña 3, `ventanilla.texcoco` → Solicitudes → «Nueva solicitud»** · M2-S2

1. Pega la clave, «Buscar» y «Recibir solicitud». **Anota el folio**: lo vas a usar en todo lo demás.
2. Abre un documento para enseñar que está anexado.
3. Marca el primero como **Inválido**, con el motivo `La identificación no está vigente`. Los demás, **Válido**.
4. «Guardar validación».

**Pestaña 1 → Consultar folio.** Escribe el folio. La persona ve qué documento está mal y por qué. Escribe su clave `PRE-` y adjunta otro PDF.

**De regreso en la pestaña 3 (F5):** marca el documento como **Válido**, «Guardar validación» y «Turnar al área responsable».

> «No es una palomita: cada documento es válido o inválido, con su motivo. Si algo está mal, la persona lo corrige en línea y el expediente no avanza hasta que cumple.»

### Paso 5. Registrar la visita en campo
**Pestaña 7, `tecnico.texcoco` → Visitas (F5) → «Registrar la visita»** · M3-S1

Al turnar, el sistema asignó la visita al técnico de la Delegación. Las visitas se atienden en el orden en que se turnaron: solo la del turno 1 tiene el botón.

Superficie medida: `11`. Número de árboles: `9500`. Vértices, uno por renglón:

```
430000, 2130000
430332, 2130000
430332, 2130332
430000, 2130332
```

El polígono aparece sobre la imagen de satélite. Si su superficie difiere más de 10% de la medida, sale un aviso en rojo: para verlo, cambia `11` por `15` y regrésalo a `11`.

«Guardar la visita».

> «La visita la hace el técnico de campo con su propia cuenta, en el orden en que le llegan, y el polígono se ve sobre el satélite.»

### Paso 6. Emitir el dictamen técnico
**Pestaña 4, `area.tecnica` → Dictaminación (F5)** · M3-S2

1. Abre el folio. Enseña la calculadora: **86.4% de densidad, 11 ha × $2,000 = $22,000**.
2. Marca **Cumple** en todos los puntos y contesta los criterios de prioridad.
3. «Emitir dictamen».

> «La persona técnica revisa punto por punto y el sistema arma el dictamen al final. Si un solo punto no cumple, sale no factible y dice cuál fue.»

Abre el folio desde Dictaminación: en **«Documentos del expediente»** está el **Dictamen técnico en PDF**.

### Paso 7. Emitir el dictamen jurídico
**Pestaña 5, `juridica` → Dictaminación (F5)** · M3-S3

Abre el folio, marca **Cumple** en todo y «Emitir dictamen».

> «Sin los dos dictámenes la solicitud no llega al comité.»

En el expediente queda también el **Dictamen jurídico en PDF**.

### Paso 8. Cerrar la recepción y emitir el listado preliminar
**Pestaña 2, `ejecutora`** · M3-S4

1. **Convocatorias →** la nueva de Capturando Carbono **→ «Cerrar la recepción»**. Motivo: `Se atendió la demanda`. «Confirmar el cierre».
2. **Comité → Capturando Carbono**. Arriba, elige la **Segunda convocatoria 2026**.
3. «Emitir el listado preliminar».

> «Las reglas de este programa dicen que se dictamina al cierre de la convocatoria. Por eso el sistema no deja emitir el listado antes.»

### Paso 9. Sesionar con el comité
**Misma pantalla** · M4-S1 y M4-S2

1. En «Convocar la sesión», lugar `Conjunto SEDAGRO, Metepec`. «Convocar». La sesión queda para hoy, porque la invitación salió con los días que piden las reglas.
2. Marca a todos los asistentes, con voto y sin voto.
3. Presupuesto `314160` → «Generar las listas».
4. Enseña los votos: el máximo son los presentes con derecho a voto. Si agregas una abstención, baja uno a favor.
5. Acuerdo: `CC-01/2026`. «Registrar la sesión».
6. «Imprimir y adjuntar el acta» → adjunta tu PDF como acta firmada → regresa a «← Comité».

> «El sistema cuenta a los participantes, revisa el quórum y ordena las solicitudes por puntos hasta donde alcanza el presupuesto. Sin el acta firmada no se pueden publicar los resultados.»

### Paso 10. Publicar los resultados
**Comité → Capturando Carbono → Segunda convocatoria → «Publicar resultados»** · M4-S3

En la pestaña 1 → **Resultados (F5)** está el folio, sin nombres.

### Paso 11. Del contrato al cierre
**En todas: Apoyos (F5), y busca el folio.** · M5-S1, M5-S2, M5-S3 y M6-S1

| | Pestaña | Qué haces |
|---|---|---|
| 1 | 4, `area.tecnica` | «Generar el contrato». Abre **«Contrato de Adhesión»**: es el PDF con las actividades comprometidas y los pagos |
| 2 | 3, `ventanilla.texcoco` | «Notificar y citar a firma» → Guardar |
| 3 | 3, `ventanilla.texcoco` | «Registrar la firma del contrato» → marca el documento bancario → Guardar |
| 4 | 4, `area.tecnica` | «Solicitar la ministración 1» |
| 5 | 6, `finanzas` | **Nómina** → marca el pago → «Dispersar la nómina» → «Ver PDF» |
| 6 | 3, `ventanilla.texcoco` | «Confirmar que se recibió el pago 1» |
| 7 | 3, `ventanilla.texcoco` | «Recibir el informe final» |
| 8 | 3, `ventanilla.texcoco` | «Registrar la verificación en campo» → `100` → marca la minuta → Guardar |
| 9 | 4, `area.tecnica` | «Solicitar la ministración 2» |
| 10 | 6, `finanzas` | «Dispersar el pago 2» → Guardar |
| 11 | 3, `ventanilla.texcoco` | «Confirmar que se recibió el pago 2». Queda **Cerrado** |

> «Se paga 70% al firmar y 30% cuando se verifica el trabajo en campo. El sistema dice a quién le toca cada paso y nadie puede dar el de otro.»

### Paso 12. Consultar la solicitud
**Pestaña 1 → Consultar folio** · M2-S3

Escribe el folio. Se ve cada etapa con su fecha y, aparte, los acuses. Abre el último: debe decir «Acuse auténtico».

Después, **Entrar → «Crear mi cuenta de solicitante»**: folio, la CURP de la solicitud (`EEAA850315MMCJRN01`) o la clave de pre-registro, un usuario y una contraseña. En **Mi cuenta** están la solicitud, el contrato en PDF, los pagos, el informe final y la firma de muestra, que se dibuja y aparece en el contrato firmado.

> «La persona ve qué se aprobó y cuándo, sin ver el expediente interno ni quién dictaminó.»

### Paso 13. Bajas, padrón e informe
**Pestaña 2, `ejecutora`** · M7-S1 y M7-S2

1. **Apoyos → filtro «Bajas»**: hay una de 2025 con $13,300 por reintegrar. «Registrar el depósito del reintegro».
2. **Padrón** y **Tablero**.
3. **Informe → «Emitir el informe»**.

### Para cerrar

> «El mismo camino funciona para los cuatro programas. Cada uno tiene su convocatoria, sus requisitos, sus criterios, su comité y su forma de pago.»

## 4. Qué cambia en cada programa

| | PSAHEM | Plantaciones Sustentables | Guardabosques |
|---|---|---|---|
| Convocatoria | Se crea igual | Se crea igual | **No crees otra**: la de 2026 sigue abierta todo el año. Entra directo a ella |
| Solicitante | Igual que arriba | Igual; el correo es obligatorio | El ejido. Propone a una persona, que lleva su nombre, apellidos y CURP |
| Concepto y superficie | «Cuenca alta», `20` ha o más | «Plantación forestal comercial», `3` ha, y el tipo de plantación | No lleva: es un apoyo por persona |
| Visita | Cobertura arbolada: `80` | Solo la superficie | No lleva visita; después de turnar sigue el dictamen |
| Cerrar la recepción antes del listado | Sí | No hace falta | No: sigue recibiendo |
| Acuerdo del comité | `CT-01/2026` | `PS-01/2026` | `PEG-01/2026`, y pide cuántos vocales hay |
| Pago | Dos pagos, con **cheque** | Dos pagos, y además se entrega planta | **Cuatro** pagos de $6,387.50 |
| Antes de cada pago | Nada | Nada | La ventanilla registra los reportes mensuales del periodo |
| Cierre | Informe final y verificación | Informe final y verificación | Evidencia de que informó a su núcleo agrario |

**Planta (M6-S2).** En Plantaciones, después de firmar el contrato: pestaña 4 → Apoyos → filtro «Todos» → «Emitir el vale de planta», con especie `Pinus greggii`, piezas `3000` y vivero `Vivero de PROBOSQUE en Metepec`. Luego, pestaña 3 → filtro «Todos» → «Registrar la entrega de planta».

**Datos para Guardabosques:** núcleo `Ejido de ejemplo`, presidencia `Ana` / `Ejemplo` / `Arriaga`, persona propuesta `Bruno` / `Ejemplo` / `Barrera`, CURP `EEBB790822HMCJRR09`, municipio Texcoco, superficie a vigilar `350`.

## 5. Si hay poco tiempo

No hace falta crear nada, porque hay expedientes de ejemplo en cada etapa:

- **Solicitud con todo adjunto:** con `ventanilla.toluca`, en «Nueva solicitud», busca la clave `PRE-EJEMPLO`.
- **Dictaminar:** con `area.tecnica` y `juridica`, en Dictaminación, hay expedientes de los cuatro programas por dictaminar.
- **Sesionar:** con `ejecutora`, en Comité → Plantaciones, hay una sesión convocada para hoy.
- **Seguir un apoyo:** en Apoyos, filtro «Todos», hay apoyos en distintas etapas.

## 6. Si quieren comprobar que el sistema no deja hacer trampa

- Crear una convocatoria con fecha de inicio pasada: no deja.
- Editar una convocatoria publicada: no hay botón; solo fe de erratas y cierre.
- Turnar con un documento inválido: no deja.
- Marcar como inválido sin motivo: pide el motivo.
- Sesionar sin quórum o con más votos que presentes: no deja.
- Publicar resultados sin el acta firmada: no deja.
- Pagar sin contrato firmado: el botón no aparece.
- Entrar con otra ventanilla a un folio de Texcoco: no lo ve.

## 7. Preguntas que puede hacer el profe

**¿Cómo separaron los programas?**
Hay una plantilla común y cada programa agrega lo suyo: requisitos, criterios, puntos del dictamen, comité y pagos. Las convocatorias son independientes.

**¿De dónde salen los cálculos?**
De la convocatoria y las reglas de operación 2026. En Capturando Carbono, 1,000 árboles por hectárea son el 100% de densidad y se pagan $2,000 por hectárea.

**¿Cómo se priorizan las solicitudes?**
Por puntos y, en empate, por fecha de registro. PSAHEM y Guardabosques publican cuánto vale cada criterio. Capturando Carbono y Plantaciones dan los criterios pero no los puntos: ahí damos un punto por criterio, y es lectura nuestra.

**¿Por qué emitir el acuse no es un servicio?**
Porque sale solo al terminar cada paso. Verificarlo sí lo hace el usuario y es parte de «Consultar la solicitud».

**¿El sello digital es oficial?**
No, es propuesta nuestra. PROBOSQUE tendría que validarlo. No sustituye la firma del contrato.

**¿Manda correos?**
No. El aviso queda en el sistema y la persona lo ve con su folio.

**¿Los datos son reales?**
No. Personas, predios y solicitudes son de ejemplo. Las reglas, los montos, los municipios y las oficinas sí son de los documentos oficiales.

**¿Qué falta?**
Restauración Hidrológico-Forestal y Manejo Forestal Sustentable, imprimir el contrato, mandar correos, la capacitación de guardabosques y el registro de quejas. Está en el Plan del MVP, sección 1.5.

## 8. Si algo sale mal

| Qué pasa | Qué hacer |
|---|---|
| La página tarda en abrir | Está despertando. Esperen cerca de un minuto |
| No aparece lo que acaban de hacer en otra pestaña | F5 |
| Los pide entrar otra vez o faltan datos | Se reinició. Vuelvan a entrar y empiecen desde el paso 1 |
| En Comité no está la solicitud | Arriba está elegida otra convocatoria. Elijan la **Segunda convocatoria 2026** |
| No deja emitir el listado | Falta un dictamen, o falta cerrar la recepción |
| No deja registrar la sesión | Falta «Generar las listas» o el número de acuerdo |
| No aparece «Publicar resultados» o marca error | Falta adjuntar el acta firmada |
| Un botón de «Apoyos» no aparece | Le toca a otra cuenta. La tarjeta dice a quién |
