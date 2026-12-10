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
  ['PEG', 'Programa Estatal de Guardabosques', 'FO-PB-501A', false],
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
    params: { metodo: 'densidad', arbolesPorHa100: 1000, minimos: { templada: 60, tropical: 50, semiarida: 50 }, fuente: 'CONV-048 a CONV-051' } },
  { clave: 'PFC', programa: 'PLAN', nombre: 'Plantación forestal comercial maderable y no maderable', monto: 10000, sup_min: 1, sup_max: 150, refrendo: false,
    params: { fuente: 'CONV-052, CONV-053' } },
  { clave: 'PFC-MANT', programa: 'PLAN', nombre: 'Mantenimiento de plantaciones forestales comerciales y sistemas agroforestales', monto: 5000, sup_min: 0.5, sup_max: 150, refrendo: true,
    params: { fuente: 'CONV-054, CONV-057' } },
  { clave: 'NAV-MANT', programa: 'PLAN', nombre: 'Mantenimiento de plantaciones navideñas', monto: null, sup_min: 0.5, sup_max: null, refrendo: true,
    params: { fuente: 'CONV-059' } },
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
];
export const CONVOCATORIA_2026 = {
  ejercicio: 2026, nombre: 'Convocatoria 2026 de los programas de apoyo forestal',
  inicio: '2026-01-28', // día hábil siguiente a la publicación en la Gaceta del 27 de enero de 2026 (CONV-091)
  cierre: '2026-03-27', // PSAHEM y Capturando Carbono (CONV-091). Para Plantaciones usamos la misma fecha: por confirmar.
  plazo_dias: 5,        // CONV-085
  inhabiles: [['2026-02-02', 'Día de la Constitución'], ['2026-03-16', 'Natalicio de Benito Juárez']],
};
// Usuarios de demostración. La contraseña de todos está en el README.
export const USUARIOS = [
  ['ventanilla.toluca', 'Ventanilla Toluca', 'ventanilla', '01'], ['ventanilla.valle', 'Ventanilla Valle de Bravo', 'ventanilla', '07'],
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
] };

// Cómo paga y qué pide cada programa después de la aprobación, para mostrarlo en la solicitud. Cada frase sale de sus reglas de operación.
export const FICHAS = {
  PSAHEM: { pagos: 'Dos pagos: 70% después de firmar el Contrato de Adhesión y 30% con el informe final y la verificación en campo.', fuente: 'PSAH-022, PSAH-023, PSAH-024',
    orden: 'Si el presupuesto no alcanza, se asigna por la tabla de puntos del programa.', fuenteOrden: 'PSAH-036' },
  CC: { pagos: 'Hasta 5 hectáreas aprobadas, un solo pago después de firmar el contrato. Con más de 5 hectáreas, 70% al firmar y 30% con el informe final.', fuente: 'CC-018, CC-020, CC-021',
    orden: 'Al firmar se entrega copia del documento del banco.', fuenteOrden: 'CC-066' },
  PLAN: { pagos: 'Dos pagos: 70% después de firmar el contrato y 30%, o la parte proporcional de lo realizado, al concluir las actividades.', fuente: 'PLAN-011, PLAN-012, PLAN-020',
    orden: 'Al firmar se entrega copia de un documento bancario con CLABE.', fuenteOrden: 'PLAN-055, PLAN-056' },
};
