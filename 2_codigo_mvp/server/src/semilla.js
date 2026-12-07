// Datos iniciales. Lo que viene de un documento oficial lleva su clave de evidencia; lo demás está marcado como ejemplo.

// Claves de delegación observadas en los folios publicados (LST-021).
export const DELEGACIONES = [
  ['01', 'Toluca'], ['02', 'Naucalpan'], ['03', 'Texcoco'], ['04', 'Tejupilco'], ['05', 'Atlacomulco'],
  ['06', 'Coatepec Harinas'], ['07', 'Valle de Bravo'], ['08', 'Amecameca'], ['09', 'Jilotepec'],
];
// EJEMPLO: no tenemos el listado oficial de qué municipios atiende cada Delegación. Cargamos solo el municipio
// sede y algunos vecinos para probar la regla RN-4. Hay que sustituirlo por el catálogo oficial.
export const MUNICIPIOS = [
  ['Toluca', '01'], ['Zinacantepec', '01'], ['Naucalpan de Juárez', '02'], ['Huixquilucan', '02'], ['Texcoco', '03'],
  ['Tejupilco', '04'], ['Atlacomulco', '05'], ['Coatepec Harinas', '06'], ['Valle de Bravo', '07'], ['Amanalco', '07'],
  ['Amecameca', '08'], ['Jilotepec', '09'],
];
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
];
export const CLAVE_DEMO = 'probosque2026';
