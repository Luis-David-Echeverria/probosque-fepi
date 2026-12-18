// Datos iniciales. Lo que viene de un documento oficial lleva su clave de evidencia; lo demás lo dice su comentario.

// Claves de delegación observadas en los folios publicados (LST-021).
export const DELEGACIONES = [
  ['01', 'Toluca'], ['02', 'Naucalpan'], ['03', 'Texcoco'], ['04', 'Tejupilco'], ['05', 'Atlacomulco'],
  ['06', 'Coatepec Harinas'], ['07', 'Valle de Bravo'], ['08', 'Amecameca'], ['09', 'Jilotepec'],
];
// Oficina de cada Delegación: domicilio y teléfono de la misma tabla de la Convocatoria 2026, Base CUARTA (CONV-080 a CONV-082).
// La de Jilotepec aparece sin número telefónico.
export const OFICINAS = {
  '01': ['Rancho Guadalupe S/N, Conjunto SEDAGRO, C.P. 52140, Metepec', '722 878 9907'],
  '02': ['Avenida de la Santa Cruz S/N, Parque Naucalli, Col. Boulevares, C.P. 53140, Naucalpan de Juárez', '722 878 9908'],
  '03': ['Emiliano Zapata S/N, Col. Barrio Santa Úrsula, C.P. 56190, Texcoco', '722 878 9909'],
  '04': ['Patriotismo S/N, Col. Independencia, Zacatepec, C.P. 51412, Tejupilco', '722 878 9910'],
  '05': ['Circuito Vial Jorge Jiménez Cantú S/N, Col. Las Fuentes, Atlacomulco', '722 878 9911'],
  '06': ['Km. 1 de la Carretera Coatepec Harinas - Ixtapan de la Sal, Primera de San Miguel, C.P. 51700, Coatepec Harinas', '722 878 9912'],
  '07': ['Boulevard Juan Herrera y Piña S/N, Centro de Servicios Administrativos, Edificio E, Interior 101, Col. El Calvario, C.P. 51200, Valle de Bravo', '722 878 9913'],
  '08': ['Calle Plaza de la Constitución S/N, Col. Centro, C.P. 56900, Amecameca', '722 878 9914'],
  '09': ['Avenida Guerrero esquina Justo Sierra, Unidad campesina José Martínez, Col. El Deni, C.P. 54240, Jilotepec', null],
};
// Municipios que atiende cada Delegación, según la tabla de oficinas de la Convocatoria 2026, Base CUARTA (CONV-080 a CONV-082).
const POR_DELEGACION = {
  '01': 'Almoloya de Juárez, Almoloya del Río, Atizapán, Calimaya, Capulhuac, Chapultepec, Huixquilucan, Joquicingo, Lerma, Metepec, Mexicaltzingo, Ocoyoacac, Otzolotepec, Rayón, San Antonio la Isla, San Mateo Atenco, Temoaya, Tenango del Valle, Texcalyacac, Tianguistenco, Toluca, Xalatlaco, Xonacatlán, Zinacantepec',
  '02': 'Apaxco, Atizapán de Zaragoza, Coacalco de Berriozábal, Coyotepec, Cuautitlán, Cuautitlán Izcalli, Ecatepec de Morelos, Huehuetoca, Hueypoxtla, Isidro Fabela, Jaltenco, Jilotzingo, Melchor Ocampo, Naucalpan de Juárez, Nextlalpan, Nicolás Romero, Teoloyucan, Tepotzotlán, Tequixquiac, Tlalnepantla de Baz, Tultepec, Tultitlán, Zumpango',
  '03': 'Acolman, Axapusco, Chiautla, Chicoloapan, Chiconcuac, Chimalhuacán, La Paz, Nezahualcóyotl, Nopaltepec, Otumba, Papalotla, San Martín de las Pirámides, Atenco, Tecámac, Temascalapa, Teotihuacán, Tepetlaoxtoc, Texcoco, Tezoyuca, Tonanitla',
  '04': 'Amatepec, Luvianos, San Simón de Guerrero, Sultepec, Tejupilco, Temascaltepec, Tlatlaya',
  '05': 'Acambay, Atlacomulco, El Oro, Ixtlahuaca, Jiquipilco, Jocotitlán, Morelos, San Felipe del Progreso, San José del Rincón, Temascalcingo',
  '06': 'Almoloya de Alquisiras, Coatepec Harinas, Ixtapan de la Sal, Malinalco, Ocuilan, Tenancingo, Texcaltitlán, Tonatico, Villa Guerrero, Zacualpan, Zumpahuacán',
  '07': 'Amanalco, Donato Guerra, Ixtapan del Oro, Otzoloapan, Santo Tomás, Valle de Bravo, Villa de Allende, Villa Victoria, Zacazonapan',
  '08': 'Amecameca, Atlautla, Ayapango, Chalco, Cocotitlán, Ecatzingo, Ixtapaluca, Juchitepec, Ozumba, Temamatla, Tenango del Aire, Tepetlixpa, Tlalmanalco, Valle de Chalco',
  '09': 'Aculco, Chapa de Mota, Jilotepec, Polotitlán, Soyaniquilpan de Juárez, Timilpan, Villa del Carbón',
};
export const MUNICIPIOS = Object.entries(POR_DELEGACION).flatMap(([d, lista]) => lista.split(', ').map((m) => [m, d]));
export const PROGRAMAS = [
  ['PSAHEM', 'Pago por Servicios Ambientales Hidrológicos', 'FO-PB-501A', true],
  ['CC', 'Capturando Carbono', 'FO-PB-501A', true],
  ['PLAN', 'Plantaciones Sustentables', 'FO-PB-501A', true],
  ['RHF', 'Restauración Hidrológico-Forestal', 'FO-PB-501A', false],
  ['MFS', 'Manejo Forestal Sustentable', 'FO-PB-501B', false],
  ['PEG', 'Programa Estatal de Guardabosques', 'Solicitud Única del programa', true],
];
export const TIPOS_PERSONA = [
  ['propietario', 'Propietario'], ['poseedor', 'Poseedor'], ['nucleo_agrario', 'Núcleo agrario (ejido o comunidad)'], ['sociedad', 'Sociedad (persona jurídica colectiva)'],
];
const ZONAS_PSA = { templada: 50, tropical: 40, semiarida: 40 };
// Conceptos de la Convocatoria 2026 para los programas del MVP. El mantenimiento de plantaciones navideñas no da dinero: entrega planta y acompañamiento técnico.
export const CONCEPTOS_2026 = [
  { clave: 'PSA-ALTA', programa: 'PSAHEM', nombre: 'PSAHEM · Cuenca alta (prioridad 1)', monto: 3500, sup_min: 20, sup_max: 400, refrendo: true,
    params: { metodo: 'cobertura', minimos: ZONAS_PSA, montoFsc: 3600, supMaxFsc: 450, fuente: 'CONV-033, CONV-034, CONV-035' } },
  { clave: 'PSA-MEDIA', programa: 'PSAHEM', nombre: 'PSAHEM · Cuenca media y baja (prioridad 2)', monto: 1500, sup_min: 20, sup_max: 300, refrendo: true,
    params: { metodo: 'cobertura', minimos: ZONAS_PSA, montoFsc: 1700, supMaxFsc: 300, fuente: 'CONV-036, CONV-037' } },
  { clave: 'CC', programa: 'CC', nombre: 'Capturando Carbono', monto: 2000, sup_min: 1, sup_max: 200, refrendo: true,
    params: { metodo: 'densidad', arbolesPorHa100: 1000, tipos: ['Plantación maderable', 'Plantación navideña', 'Reforestación'], minimos: { templada: 60, tropical: 50, semiarida: 50 }, fuente: 'CONV-048 a CONV-051' } },
  { clave: 'PFC', programa: 'PLAN', nombre: 'Plantación forestal comercial maderable y no maderable', monto: 10000, sup_min: 1, sup_max: 150, refrendo: false,
    params: { tipos: ['Maderable', 'Navideño', 'Agave', 'Celulósico', 'Dendroenergéticos', 'Follaje', 'Biocombustible', 'Agroforestal', 'Otros'], plantaMax: 2500, fuente: 'CONV-052, CONV-053, PLAN-015 a PLAN-017' } },
  { clave: 'PFC-MANT', programa: 'PLAN', nombre: 'Mantenimiento de plantaciones forestales comerciales y sistemas agroforestales', monto: 5000, sup_min: 0.5, sup_max: 150, refrendo: true,
    params: { plantaMax: 1250, fuente: 'CONV-054, CONV-057, PLAN-026' } },
  { clave: 'NAV-MANT', programa: 'PLAN', nombre: 'Mantenimiento de plantaciones navideñas', monto: 0, sup_min: 0.5, sup_max: null, refrendo: true,
    params: { soloPlanta: true, plantaMax: 1250, fuente: 'CONV-059, PLAN-030' } },
  // Guardabosques tiene su propia convocatoria, publicada el 23 de marzo de 2026: recibe desde el día hábil siguiente y queda abierta todo el ejercicio (PEGC-026).
  // El apoyo es por persona, no por hectárea: la cantidad siempre es 1, porque solo se elige una persona por núcleo agrario (PEGR-040).
  { clave: 'PEG', programa: 'PEG', nombre: 'Guardabosque designado por el núcleo agrario', monto: 25550, sup_min: 1, sup_max: 1, refrendo: true,
    params: { unidad: 'persona', fuente: 'PEGC-006, PEGC-007' } },
];
// Lista de documentos del formato FO-PB-501A, sección IV (FORM-009).
export const REQUISITOS_2026 = [
  { numero: 1, descripcion: 'Identificación oficial vigente con fotografía', regla: { siempre: true } },
  { numero: 2, descripcion: 'CURP actualizada', regla: { siempre: true } },
  { numero: 3, descripcion: 'FO-PB-502, Registro de información de la persona solicitante', regla: { siempre: true } },
  { numero: 4, descripcion: 'Documento que acredita la propiedad o posesión del terreno', regla: { siempre: true } },
  { numero: 5, descripcion: 'Acta de asamblea de incorporación a los programas, inscrita o en trámite ante el RAN', regla: { tipos: ['nucleo_agrario'] } },
  { numero: 6, descripcion: 'Acta de asamblea de elección vigente de los órganos de representación, o credenciales del RAN', regla: { tipos: ['nucleo_agrario'] } },
  { numero: 7, descripcion: 'Documento protocolizado de la constitución legal', regla: { tipos: ['sociedad'] } },
  { numero: 8, descripcion: 'Documento vigente que acredita la representación', regla: { representante: true } },
  { numero: 9, descripcion: 'Proyecto Técnico de Restauración Forestal Integral', regla: { conceptos: ['RFI-1', 'RFI-2'] } },
  { numero: 10, descripcion: 'Registro o bitácora de la plantación, o su trámite', regla: { conceptos: ['CC', 'NAV-MANT'] } },
  { numero: 11, descripcion: 'Certificado del manejo forestal', regla: { programa: 'PSAHEM', certificado: true } },
  // Guardabosques tiene su propio formato, versión 1 de noviembre de 2025 (FORM-021), y pide los documentos de PEGR-015 a PEGR-028. Van del 101 al 115: el número
  // del formato más 100, para no mezclarlos con los del FO-PB-501A. Falta el 108, el Contrato de Adhesión, porque se firma hasta que el comité aprueba.
  ...[
    [1, 'Identificación oficial vigente con fotografía de la persona propuesta'], [2, 'CURP actualizada de la persona propuesta'], [3, 'Copia certificada del acta de nacimiento'],
    [4, 'Credencial del RAN, certificado parcelario o constancia de pertenencia al núcleo agrario'], [5, 'Informe de no antecedentes penales, de 90 días o menos'], [6, 'Certificado médico, de 90 días o menos'],
    [7, 'Comprobante de domicilio, de 90 días o menos'], [9, 'Fotografía digital reciente, tamaño infantil'], [10, 'Documento que acredita la propiedad o posesión del terreno forestal'],
    [11, 'Acta de asamblea de elección de los órganos de representación, inscrita ante el RAN'], [12, 'Acta de asamblea que designa a la persona propuesta, inscrita o en trámite ante el RAN'],
    [13, 'Escrito de que no existe conflicto en el núcleo agrario'], [14, 'Carta del Comisariado: sin sanciones administrativas ni adeudos con PROBOSQUE'], [15, 'Carta Compromiso de Protección de Afluentes'],
  ].map(([n, descripcion]) => ({ numero: 100 + n, descripcion, regla: { programa: 'PEG' } })),
  { numero: 116, descripcion: 'Escrito de ratificación firmado por el órgano de representación', regla: { programa: 'PEG', refrendo: true } },   // PEGR-041
];
// Plazo para completar los documentos: cinco días hábiles (CONV-085).
export const DIAS_COMPLETAR = 5;
export const conceptosDe = (programa) => CONCEPTOS_2026.filter((k) => k.programa === programa);
// Cada convocatoria lleva solo los documentos de su programa.
export const requisitosDe = (programa) => REQUISITOS_2026.filter((r) => {
  if (programa === 'PEG' || r.regla.programa === 'PEG') return r.regla.programa === programa;
  if (r.regla.programa) return r.regla.programa === programa;
  return !r.regla.conceptos || conceptosDe(programa).some((k) => r.regla.conceptos.includes(k.clave));
});
// Documentos oficiales que vienen con la aplicación: [clave, nombre, archivo, tipo, bytes]. Son los publicados en la Gaceta y en la página de PROBOSQUE.
const PDF = 'application/pdf';
export const ARCHIVOS_OFICIALES = [
  ['conv-2026', 'Convocatoria 2026, Gaceta del Gobierno del 27 de enero de 2026.pdf', 'Convocatoria_2026.pdf', PDF, 383411],
  ['conv-peg-2026', 'Convocatoria del Programa Estatal de Guardabosques, Gaceta del Gobierno del 23 de marzo de 2026.pdf', 'Convocatoria_Guardabosques_2026.pdf', PDF, 659104],
  ['ro-psahem-2026', 'Reglas de operación PSAHEM 2026.pdf', 'Reglas_PSAHEM_2026.pdf', PDF, 466955],
  ['ro-cc-2026', 'Reglas de operación Capturando Carbono 2026.pdf', 'Reglas_Capturando_Carbono_2026.pdf', PDF, 435540],
  ['ro-plan-2026', 'Reglas de operación Plantaciones Sustentables 2026.pdf', 'Reglas_Plantaciones_Sustentables_2026.pdf', PDF, 414768],
  ['ro-peg-2026', 'Reglas de operación Guardabosques 2026.pdf', 'Reglas_Guardabosques_2026.pdf', PDF, 745988],
  ['fo-501a', 'FO-PB-501A Solicitud Única 2026.docx', 'FO-PB-501A_Solicitud_Unica_2026.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 79816],
  ['fo-peg', 'Solicitud Única del Programa Estatal de Guardabosques.pdf', 'Solicitud_Unica_Guardabosques_2026.pdf', PDF, 152409],
];
const doc = (tipo, nombre, archivo) => ({ tipo, nombre, archivo });
export const reglasYFormatos = (programa) => [
  { PSAHEM: doc('reglas', 'Reglas de operación de PSAHEM 2026', 'ro-psahem-2026'), CC: doc('reglas', 'Reglas de operación de Capturando Carbono 2026', 'ro-cc-2026'),
    PLAN: doc('reglas', 'Reglas de operación de Plantaciones Sustentables 2026', 'ro-plan-2026'), PEG: doc('reglas', 'Reglas de operación de Guardabosques 2026', 'ro-peg-2026') }[programa],
  programa === 'PEG' ? doc('formatos', 'Solicitud Única del Programa Estatal de Guardabosques', 'fo-peg') : doc('formatos', 'Solicitud Única, FO-PB-501A', 'fo-501a'),
];
// Qué apoya cada programa, con las palabras de la Base PRIMERA de su convocatoria.
export const SEMBLANZAS = {
  PSAHEM: 'Apoya la protección, conservación, mantenimiento e incremento de la cobertura forestal en las zonas de recarga de agua.',
  CC: 'Apoya actividades que generan el servicio ambiental de captura de carbono en plantaciones y reforestaciones.',
  PLAN: 'Apoya la reconversión de terrenos agropecuarios a plantaciones forestales comerciales y su mantenimiento.',
  PEG: 'Apoya a la persona que cada núcleo agrario designa para vigilar y proteger sus terrenos forestales.',
};
export const NOMBRES_CORTOS = { PSAHEM: 'Pago por Servicios Ambientales Hidrológicos', CC: 'Capturando Carbono', PLAN: 'Plantaciones Sustentables', PEG: 'Guardabosques' };
// Recepción desde el día hábil siguiente a la publicación en la Gaceta (27 de enero de 2026) y hasta el 27 de marzo (CONV-091).
// Guardabosques se publicó el 23 de marzo y recibe durante todo el ejercicio (PEGC-026).
export const CONVOCATORIAS_2026 = ['PSAHEM', 'CC', 'PLAN', 'PEG'].map((programa) => ({ programa, ejercicio: 2026, numero: 1, nombre: `Convocatoria 2026 ${NOMBRES_CORTOS[programa]}`, semblanza: SEMBLANZAS[programa], estado: 'publicada',
  ...(programa === 'PEG' ? { inicio: '2026-03-24', cierre: '2026-12-31', publicada_en: '2026-03-23' } : { inicio: '2026-01-28', cierre: '2026-03-27', publicada_en: '2026-01-27' }),
  documentos: [programa === 'PEG' ? doc('convocatoria', 'Convocatoria de Guardabosques, Gaceta del 23 de marzo de 2026', 'conv-peg-2026') : doc('convocatoria', 'Convocatoria 2026, Gaceta del 27 de enero de 2026', 'conv-2026'), ...reglasYFormatos(programa)] }));

// Grupos que pregunta cada formato oficial: FO-PB-501A, numeral I.4, y Solicitud Única de Guardabosques. Una persona puede pertenecer a varios.
export const GRUPOS = {
  general: ['Mujeres o pueblos indígenas', 'Personas afromexicanas', 'Personas con enfermedades crónico degenerativas', 'Víctimas u ofendidas en delitos con perspectiva de género', 'Repatriadas',
    'Mujeres cuidadoras de hijas e hijos de mujeres privadas de su libertad'],
  PEG: ['Mujeres o grupo de mujeres', 'Pueblos indígenas', 'Comunidad afromexicana', 'Jóvenes o grupo de jóvenes'],
};
// Usuarios de demostración. La contraseña de todos está en el README.
export const USUARIOS = [
  ['ventanilla.toluca', 'Ventanilla Toluca', 'ventanilla', '01'], ['ventanilla.naucalpan', 'Ventanilla Naucalpan', 'ventanilla', '02'], ['ventanilla.texcoco', 'Ventanilla Texcoco', 'ventanilla', '03'],
  ['ventanilla.tejupilco', 'Ventanilla Tejupilco', 'ventanilla', '04'], ['ventanilla.atlacomulco', 'Ventanilla Atlacomulco', 'ventanilla', '05'], ['ventanilla.coatepec', 'Ventanilla Coatepec Harinas', 'ventanilla', '06'],
  ['ventanilla.valle', 'Ventanilla Valle de Bravo', 'ventanilla', '07'], ['ventanilla.amecameca', 'Ventanilla Amecameca', 'ventanilla', '08'], ['ventanilla.jilotepec', 'Ventanilla Jilotepec', 'ventanilla', '09'],
  ['ejecutora', 'Instancia ejecutora', 'ejecutora', null], ['admin', 'Responsable de sistemas', 'admin', null],
  ['area.tecnica', 'Área responsable del programa', 'area', null], ['juridica', 'Unidad Jurídica', 'juridica', null],
  ['finanzas', 'Dirección de Administración y Finanzas', 'finanzas', null],
  // personal técnico de campo de cada Delegación: hace las visitas a los predios, en el orden en que se turnan
  ['tecnico.toluca', 'Técnico de campo Toluca 1', 'tecnico', '01'], ['tecnico2.toluca', 'Técnico de campo Toluca 2', 'tecnico', '01'], ['tecnico.naucalpan', 'Técnico de campo Naucalpan', 'tecnico', '02'], ['tecnico.texcoco', 'Técnico de campo Texcoco', 'tecnico', '03'],
  ['tecnico.tejupilco', 'Técnico de campo Tejupilco', 'tecnico', '04'], ['tecnico.atlacomulco', 'Técnico de campo Atlacomulco', 'tecnico', '05'], ['tecnico.coatepec', 'Técnico de campo Coatepec Harinas', 'tecnico', '06'],
  ['tecnico.valle', 'Técnico de campo Valle de Bravo', 'tecnico', '07'], ['tecnico.amecameca', 'Técnico de campo Amecameca', 'tecnico', '08'], ['tecnico.jilotepec', 'Técnico de campo Jilotepec', 'tecnico', '09'],
];
export const CLAVE_DEMO = 'probosque2026';

// Tabla de puntos de PSAHEM 2026: reglas de operación, numeral 8.1.1.1, inciso 1) (PSAH-032 a PSAH-035). Máximo 100 puntos.
// La tabla publicada salta del criterio 9 al 12. En el criterio 8 no dice cuántos puntos tiene un predio fuera de un ANP: lo dejamos en 0 y es lectura nuestra.
// Las reglas de Capturando Carbono y de Plantaciones mandan asignar «desde el puntaje más alto» (CC-081, PLAN-063) según sus criterios de priorización (numeral 8.1.2),
// pero no dicen cuánto vale cada criterio: damos un punto por cada criterio que se cumple. Es lectura nuestra.
const siNo = ([n, t, p]) => [n, t, [['Sí', p], ['No', 0]]];
export const CRITERIOS_2026 = { PSAHEM: [
  [1, 'Cobertura forestal, según el dictamen técnico', [['Bosque templado con cobertura de 50 a 100%', 8], ['Bosque tropical caducifolio con cobertura de 40 a 100%', 5], ['Vegetación de zonas semiáridas con cobertura de 40 a 100%', 3]]],
  [2, 'El predio recibió apoyos de gobierno para protección, restauración o fomento forestal el año anterior', [['No', 5], ['Sí', 3]]],
  [3, 'La persona recibe otro pago por servicios ambientales hidrológicos', [['No', 5], ['Sí', 3]]],
  [4, 'En la superficie propuesta existe tala clandestina', [['No', 8], ['Sí', 5]]],
  [5, 'En la superficie propuesta existen plagas o enfermedades forestales', [['No', 5], ['Sí', 3]]],
  [6, 'Corrientes o cuerpos de agua en el predio', [['Ríos o arroyos permanentes', 10], ['Cuerpos de agua o corrientes intermitentes', 7], ['Ninguno de los anteriores', 5]]],
  [7, 'La persona solicitante está en situación de vulnerabilidad y discriminación (indígena o mujer)', [['Sí', 5], ['No', 3]]],
  [8, 'Ubicación en un Área Natural Protegida (ANP)', [['ANP de carácter federal', 10], ['Parque o reserva de carácter estatal', 7], ['Al menos 50% en la zona de amortiguamiento del ANP', 5], ['Fuera de un ANP', 0]]],
  [9, 'Riesgo de deforestación según el índice del INECC, versión 2018', [['Muy alto y alto', 10], ['Medio', 7], ['Bajo y muy bajo', 5]]],
  [12, 'Áreas prioritarias de captación y recarga de mantos acuíferos', [['Alta y muy alta', 10], ['Baja y moderada', 5]]],
  [13, 'Acuífero según la clasificación de la CONAGUA', [['Déficit', 10], ['Disponibilidad', 5]]],
  [14, 'Certificado de buen manejo forestal', [['Sí', 14], ['No', 5]]],
],
// Criterios de priorización de Guardabosques (PEGR-031 a PEGR-039). Las reglas no dan puntos cuando el criterio no se cumple.
PEG: [
  [1, 'La persona pertenece a una comunidad o pueblo originario', 5], [2, 'El núcleo agrario no cuenta con otro apoyo de PROBOSQUE', 5],
  [3, 'Zona crítica de tala ilegal, incendios o plagas forestales', 5], [4, 'Infraestructura activa de recarga y cosecha de agua pluvial', 5],
  [5, 'Superficie forestal dentro de un Área Natural Protegida estatal', 4], [6, 'Dentro del Bosque de Agua o de una zona estratégica de recarga hídrica', 5],
  [7, 'Considera la participación de mujeres como Guardabosques', 5], [8, 'Considera a personas víctimas u ofendidas en delitos con perspectiva de género', 5],
  [9, 'Considera la participación de jóvenes de 18 a 29 años', 3],
].map(siNo),
CC: [
  [1, 'Reforestación o plantación apoyada por PROBOSQUE', 1], [2, 'Cumplió con las actividades comprometidas en ejercicios anteriores', 1], [3, 'El predio está en una zona con riesgo de deforestación', 1],
  [4, 'Hay incidencia de cambio de uso del suelo, tala ilegal u otros factores de degradación', 1], [5, 'El predio está en un Área Natural Protegida federal o estatal', 1], [6, 'No cuenta con otro apoyo de PROBOSQUE', 1],
  [7, 'El predio está en parte alta de cuenca, sitio prioritario de biodiversidad o zona de recarga de acuíferos', 1], [8, 'El predio está cerca de una zona urbana', 1], [9, 'La persona pertenece a alguno de los grupos prioritarios', 1],
].map(siNo),
PLAN: [
  [1, 'El predio tiene acondicionamiento de suelos en el polígono', 1], [2, 'La persona pertenece a alguno de los grupos prioritarios', 1], [3, 'Fue beneficiaria en años anteriores y cumplió con toda la plantación', 1],
  [4, 'Su plantación anterior fue afectada por una causa natural o ajena a la persona', 1], [5, 'Acredita la titularidad con documentos expedidos por autoridad competente', 1], [6, 'En mantenimiento: concluyó al 100% las actividades de los tres años anteriores', 1],
].map(siNo) };

// Lo que revisa el área responsable en el dictamen técnico. La última columna dice qué dato lo calcula el sistema con lo medido en la visita o con la CURP:
// superficie, masa (cobertura o densidad arbolada), incumplida o edad. Si el cálculo no da, el punto no se puede marcar como cumplido.
export const PUNTOS_TECNICOS = {
  PSAHEM: [
    ['identidad', 'Identificación y CURP de la persona solicitante corresponden a la solicitud'],                    // PSAH, 8.1.1.2
    ['ubicacion', 'El predio está en el Estado de México y en la cuenca que corresponde al concepto'],                // CONV-033, CONV-036
    ['superficie', 'La superficie medida está dentro de los límites del concepto', 'superficie'],                     // CONV-034, CONV-037
    ['masa', 'La cobertura arbolada alcanza el mínimo del concepto', 'masa'],                                         // CONV-033, CONV-036
    ['incendios', 'Sin áreas afectadas por incendios en la temporada actual ni en la anterior'],                      // PSAHEM 8.1.1.1, inelegibles V
    ['duplicidad', 'La superficie no recibe otro pago por servicios ambientales, salvo convenio'],                    // PSAH-043
  ],
  CC: [
    ['identidad', 'Identificación y CURP de la persona solicitante corresponden a la solicitud'],
    ['ubicacion', 'El predio está en el Estado de México'],
    ['superficie', 'La superficie medida está dentro de los límites del concepto', 'superficie'],                     // CONV-049
    ['masa', 'La densidad arbolada alcanza el mínimo del concepto', 'masa'],                                          // CONV-048, CC-028
    ['edad_plantacion', 'La plantación o reforestación tiene cuatro años o más'],                                     // CC 8.1.1.1
    ['bosque_natural', 'La cobertura de bosque natural no rebasa el límite de las reglas'],                           // CC 8.1.1.1, inelegibles XIII y XIV
    ['incendios', 'Sin incendios que bajen la densidad mínima'],                                                      // CC 8.1.1.1, inelegibles VI
    ['duplicidad', 'El predio no recibe otra compensación por captura de carbono'],                                   // CC 8.1.1.1, inelegibles IX
  ],
  PLAN: [
    ['identidad', 'Identificación y CURP de la persona solicitante corresponden a la solicitud'],
    ['ubicacion', 'El predio está en el Estado de México'],
    ['superficie', 'La superficie medida está dentro de los límites del concepto', 'superficie'],                     // CONV-052 a CONV-057
    ['terreno', 'El terreno es apto para el concepto solicitado'],                                                    // PLAN 8.1.1.1
    ['incendios', 'Sin incendios en la temporada anterior a la convocatoria'],                                        // PLAN 8.1.2, inelegibles VII
    ['duplicidad', 'La superficie no recibe pago por servicios ambientales'],                                         // PLAN-069
  ],
  PEG: [   // requisitos de la persona propuesta (PEGR-014, PEGR-021 a PEGR-028)
    ['mayoria', 'Es mayor de edad', 'edad'], ['nacionalidad', 'Es de nacionalidad mexicana, con acta de nacimiento certificada'], ['identidad', 'Identificación vigente y CURP corresponden a la persona propuesta'],
    ['salud', 'Está físicamente sana, con certificado médico de 90 días o menos'], ['antecedentes', 'Informe de no antecedentes penales, de 90 días o menos'],
    ['residencia', 'Radica en el área donde hará la vigilancia, con comprobante de 90 días o menos'], ['fotografia', 'Fotografía tamaño infantil reciente'],
  ],
};

// Lo que revisa la Unidad Jurídica en cada expediente. aplica: todos, o solo algún tipo de persona.
export const PUNTOS_JURIDICOS = {
  general: [
    ['propiedad', 'Acredita la propiedad o posesión del terreno', null],                                              // CC-057, CC-058, PLAN-044, PSAH-058, PSAH-059
    ['asamblea', 'Acta de asamblea de incorporación, inscrita o en trámite ante el RAN', 'nucleo_agrario'],             // FORM-009
    ['organos', 'Órganos de representación vigentes', 'nucleo_agrario'],                                              // FORM-009
    ['constitucion', 'Constitución legal protocolizada', 'sociedad'],                                                 // FORM-009
    ['representacion', 'Representación legal acreditada y vigente', 'representante'],                                 // FORM-009
    ['plano', 'Plano o croquis firmado, con al menos una coordenada del predio', null],                                // CC-061, PSAH-062
    ['litigio', 'Sin conflictos ni litigios de propiedad, posesión o representación', null],                           // PSAH-119, PLAN-081, FORM-014
    ['incumplidas', 'Sin sanciones y fuera del listado de personas beneficiarias incumplidas', null],                  // CC-143, PSAH-170
  ],
  PEG: [   // lo que corresponde al núcleo agrario
    ['propiedad', 'El núcleo agrario acredita la propiedad o posesión del terreno forestal', null],                   // PEGR-016
    ['organos', 'Órganos de representación vigentes', null],                                                          // PEGR-015, PEGR-040
    ['designacion', 'La Asamblea General designó a la persona propuesta', null],                                      // PEGR-014, PEGR-017
    ['pertenencia', 'La persona propuesta pertenece al núcleo agrario', null],                                        // PEGR-022
    ['conflicto', 'Sin conflictos en el núcleo agrario', null],                                                       // PEGR-019
    ['incumplidas', 'Sin sanciones administrativas ni adeudos con PROBOSQUE', null],                                  // PEGR-018
    ['afluentes', 'Carta Compromiso de Protección de Afluentes firmada por el Comisariado', null],                    // PEGR-020
  ],
};

// Comité de cada programa. integrantes: [clave, cargo]. Votan los integrantes; los invitados especiales solo tienen voz (CC-131, PLAN-107, PEGR-094).
// dias: días hábiles de anticipación para convocar a sesión ordinaria. La extraordinaria se convoca con un día (CC-133, PLAN-109, PEGR-096).
// Las reglas de PSAHEM remiten al Reglamento Interno del Comité Técnico, que no está publicado con ellas (PSAH-134, PSAH-135): usamos los mismos plazos que
// Capturando Carbono y Plantaciones, y las vocalías se capturan por número. Es lectura nuestra.
const MESA = [['presidencia', 'Presidencia'], ['secretaria', 'Secretaría Técnica']], CONTRALORIA = ['contraloria', 'Representante de la Secretaría de la Contraloría'];
const ESTATALES = [['conafor', 'CONAFOR en el Estado de México'], ['semarnat', 'SEMARNAT en el Estado de México'], ['uach', 'Universidad Autónoma Chapingo']], EJIDOS = ['ejidos', 'Ejidos Comunes y Productores Forestales del Estado de México, A. C.'];
export const COMITES = {
  PSAHEM: { nombre: 'Comité Técnico del FIPASAHEM', sigla: 'CT', dias: 3, alCierre: true, integrantes: MESA, vocalesPorNumero: true, requeridos: ['presidencia', 'secretaria', 'contraloria'], invitados: [CONTRALORIA] },
  CC: { nombre: 'Comité de Admisión y Seguimiento de Capturando Carbono', sigla: 'CC', dias: 3, alCierre: true, requeridos: ['presidencia', 'secretaria', 'contraloria'], invitados: [CONTRALORIA],   // CC-122 a CC-129, CC-135
    integrantes: [...MESA, ...ESTATALES, ['colegio', 'Colegio de Profesionistas Forestales del Estado de México, A. C.'], ['ampf', 'Asociación Mexicana de Profesionales Forestales, Sección Estado de México, A. C.'],
      ['pmc', 'Programa Mexicano del Carbono, A. C.'], EJIDOS] },
  PLAN: { nombre: 'Comité de Admisión y Seguimiento de Plantaciones Sustentables', sigla: 'PS', dias: 3, requeridos: ['presidencia', 'secretaria', 'contraloria'], invitados: [CONTRALORIA],   // PLAN-101 a PLAN-106, PLAN-111
    integrantes: [...MESA, ...ESTATALES, ['uaemex', 'Universidad Autónoma del Estado de México'], EJIDOS] },
  PEG: { nombre: 'Comité de Admisión y Seguimiento del Programa Estatal de Guardabosques (CASPEG)', sigla: 'CASPEG', dias: 5, alguno: ['presidencia', 'secretaria'], requeridos: [], invitados: [['oic', 'Órgano Interno de Control']],   // PEGR-089 a PEGR-097
    integrantes: [...MESA, ['dpf', 'Dirección de Protección Forestal'], ['daf', 'Dirección de Administración, Finanzas y Gestión Documental'], ['uippe', 'Unidad de Información, Planeación, Programación y Evaluación'],
      ['uj', 'Unidad Jurídica, de Igualdad de Género y Erradicación de la Violencia'], ['zonas', 'Subdirección de Atención a Zonas Críticas'], ['delegaciones', 'Coordinación de Delegaciones Regionales']] },
};
// CC-134 y PLAN-110 piden acompañar la convocatoria con el orden del día, sin dar un texto: este lo proponemos nosotros y se puede cambiar al convocar.
export const ORDEN_DIA = ['Lista de asistencia y verificación del quórum', 'Presentación del listado de solicitudes factibles y no factibles', 'Asignación según la disponibilidad presupuestal', 'Votación y acuerdos', 'Cierre de la sesión'];

// Cómo paga y qué pide cada programa después de la aprobación, para mostrarlo en la solicitud. Cada frase sale de sus reglas de operación.
export const FICHAS = {
  PSAHEM: { pagos: 'Dos pagos: 70% después de firmar el Contrato de Adhesión y 30% con el informe final y la verificación en campo.', fuente: 'PSAH-022, PSAH-023, PSAH-024',
    orden: 'Si el presupuesto no alcanza, se asigna por la tabla de puntos del programa.', fuenteOrden: 'PSAH-036' },
  CC: { pagos: 'Hasta 5 hectáreas aprobadas, un solo pago después de firmar el contrato. Con más de 5 hectáreas, 70% al firmar y 30% con el informe final.', fuente: 'CC-018, CC-020, CC-021',
    orden: 'Al firmar se entrega copia del documento del banco.', fuenteOrden: 'CC-066' },
  PLAN: { pagos: 'Dos pagos: 70% después de firmar el contrato y 30%, o la parte proporcional de lo realizado, al concluir las actividades.', fuente: 'PLAN-011, PLAN-012, PLAN-020',
    orden: 'Al firmar se entrega copia de un documento bancario con CLABE.', fuenteOrden: 'PLAN-055, PLAN-056' },
  PEG: { pagos: '$25,550 al año por Guardabosque, hasta en cuatro ministraciones, con la entrega de los reportes mensuales.', fuente: 'PEGC-006, PEGC-007, PEGR-011',
    orden: 'Se elige una persona por núcleo agrario.', fuenteOrden: 'PEGR-040' },
};

// Actividades que la persona beneficiaria se compromete a realizar y que se escriben en el Contrato de Adhesión, por concepto o por programa.
// Salen de las reglas de operación 2026 de cada programa: PSAHEM, obligaciones XIII, II y VII; Capturando Carbono, obligaciones IX a XI;
// Plantaciones, apartado 7.2, conceptos I a III; Guardabosques, 8.1.7 g), h), j) y m).
export const ACTIVIDADES = {
  PSAHEM: ['Realizar, en coordinación con PROBOSQUE, las actividades de protección, conservación y mantenimiento de las áreas forestales convenidas.',
    'Acudir a las visitas de verificación o seguimiento a las que se le convoque.',
    'Avisar por escrito, en no más de 15 días hábiles, de cualquier conflicto, siniestro o afectación al predio que impida realizar las actividades.'],
  CC: ['Conservar el predio en buenas condiciones con las actividades que mantengan o incrementen los almacenes de carbono.',
    'Mantener la vigilancia para conservar la densidad arbórea del predio.', 'Realizar con el personal de PROBOSQUE el monitoreo de la captura de carbono.'],
  PFC: ['Plantar el 100% de la superficie aprobada con la densidad definida.'],
  'PFC-MANT': ['Reponer la planta muerta.', 'Realizar dos actividades adicionales: cajeteo, deshierbe, combate de plagas y enfermedades, fertilización, podas, aplicación de hidrogel, riegos de auxilio o vigilancia.'],
  'NAV-MANT': ['Reponer la planta navideña con la planta que entrega PROBOSQUE.'],
  PLAN: ['Informar a la Delegación Regional Forestal el término de las actividades.'],
  PEG: ['Realizar recorridos sistemáticos de vigilancia y actividades de protección, conservación y restauración en su área de influencia.',
    'Denunciar las irregularidades que detecte: tala, incendios, plagas y cambio de uso de suelo.', 'Entregar cada mes el reporte de actividades en la Delegación Regional Forestal.'],
};
export const actividadesDe = (clave, programa) => [...(ACTIVIDADES[clave] || []), ...(clave !== programa ? ACTIVIDADES[programa] || [] : [])];
