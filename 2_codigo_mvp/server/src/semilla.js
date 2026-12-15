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
// Conceptos de la Convocatoria 2026 para los tres programas del MVP.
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
  { clave: 'NAV-MANT', programa: 'PLAN', nombre: 'Mantenimiento de plantaciones navideñas', monto: null, sup_min: 0.5, sup_max: null, refrendo: true,
    params: { plantaMax: 1250, fuente: 'CONV-059, PLAN-030' } },
  // Guardabosques tiene su propia convocatoria, publicada el 23 de marzo de 2026: recibe desde el día hábil siguiente y queda abierta todo el ejercicio (PEGC-026).
  // El apoyo es por persona, no por hectárea: la cantidad siempre es 1, porque solo se elige una persona por núcleo agrario (PEGR-040).
  { clave: 'PEG', programa: 'PEG', nombre: 'Guardabosque designado por el núcleo agrario', monto: 25550, sup_min: 1, sup_max: 1, refrendo: true,
    params: { unidad: 'persona', permanente: true, inicio: '2026-03-24', cierre: '2026-12-31', fuente: 'PEGC-006, PEGC-007' } },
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
export const CONVOCATORIA_2026 = {
  ejercicio: 2026, nombre: 'Convocatoria 2026 de los programas de apoyo forestal',
  inicio: '2026-01-28', // día hábil siguiente a la publicación en la Gaceta del 27 de enero de 2026 (CONV-091)
  cierre: '2026-03-27', // PSAHEM y Capturando Carbono (CONV-091). Para Plantaciones usamos la misma fecha: por confirmar.
  plazo_dias: 5,        // CONV-085
  inhabiles: [['2026-02-02', 'Día de la Constitución'], ['2026-03-16', 'Natalicio de Benito Juárez']],
  documentos: ['Convocatoria 2026, Gaceta del Gobierno del 27 de enero de 2026', 'Convocatoria del Programa Estatal de Guardabosques, Gaceta del Gobierno del 23 de marzo de 2026',
    'Reglas de operación 2026 de cada programa', 'Solicitud Única (FO-PB-501A)', 'Registro de información de la persona solicitante (FO-PB-502)'],
};
// Usuarios de demostración. La contraseña de todos está en el README.
export const USUARIOS = [
  ['ventanilla.toluca', 'Ventanilla Toluca', 'ventanilla', '01'], ['ventanilla.naucalpan', 'Ventanilla Naucalpan', 'ventanilla', '02'], ['ventanilla.texcoco', 'Ventanilla Texcoco', 'ventanilla', '03'],
  ['ventanilla.tejupilco', 'Ventanilla Tejupilco', 'ventanilla', '04'], ['ventanilla.atlacomulco', 'Ventanilla Atlacomulco', 'ventanilla', '05'], ['ventanilla.coatepec', 'Ventanilla Coatepec Harinas', 'ventanilla', '06'],
  ['ventanilla.valle', 'Ventanilla Valle de Bravo', 'ventanilla', '07'], ['ventanilla.amecameca', 'Ventanilla Amecameca', 'ventanilla', '08'], ['ventanilla.jilotepec', 'Ventanilla Jilotepec', 'ventanilla', '09'],
  ['ejecutora', 'Instancia ejecutora', 'ejecutora', null], ['admin', 'Responsable de sistemas', 'admin', null],
  ['area.tecnica', 'Área responsable del programa', 'area', null], ['juridica', 'Unidad Jurídica', 'juridica', null],
  ['finanzas', 'Dirección de Administración y Finanzas', 'finanzas', null],
];
export const CLAVE_DEMO = 'probosque2026';

// Tabla de puntos de PSAHEM 2026: reglas de operación, numeral 8.1.1.1, inciso 1) (PSAH-032 a PSAH-035). Máximo 100 puntos.
// La tabla publicada salta del criterio 9 al 12. En el criterio 8 no dice cuántos puntos tiene un predio fuera de un ANP: lo dejamos en 0 y es lectura nuestra.
// Las reglas de Capturando Carbono y de Plantaciones hablan de «puntaje» pero no publican tabla (CC-081, PLAN-063), así que no se cargan criterios para ellas.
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
].map(([n, t, p]) => [n, t, [['Sí', p], ['No', 0]]]) };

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
  PEG: [
    ['propiedad', 'Acredita la propiedad o posesión del terreno forestal', null],                                     // PEGR-016
    ['designacion', 'La persona fue designada por la Asamblea General', null],                                        // PEGR-014, PEGR-017
    ['pertenencia', 'La persona pertenece al núcleo agrario', null],                                                  // PEGR-022
    ['antecedentes', 'Informe de no antecedentes penales vigente', null],                                             // PEGR-023
    ['conflicto', 'Sin conflictos en el núcleo agrario', null],                                                       // PEGR-019
    ['incumplidas', 'Sin sanciones administrativas ni adeudos con PROBOSQUE', null],                                  // PEGR-018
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
