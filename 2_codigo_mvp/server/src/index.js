import { abrir } from './db.js';
import { crearApp } from './app.js';
const puerto = process.env.PORT || 3001;
const db = await abrir();
const app = crearApp(db);
if (process.env.DATOS_EJEMPLO === '1') await (await import('./ejemplo.js')).avanzarEjemplo(db, app.locals.servicios);
app.listen(puerto, () => console.log(`API de PROBOSQUE lista en http://localhost:${puerto}`));
