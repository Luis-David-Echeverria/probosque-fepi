import { abrir } from './db.js';
import { crearApp } from './app.js';
const puerto = process.env.PORT || 3001;
const db = await abrir();
crearApp(db).listen(puerto, () => console.log(`API de PROBOSQUE lista en http://localhost:${puerto}`));
