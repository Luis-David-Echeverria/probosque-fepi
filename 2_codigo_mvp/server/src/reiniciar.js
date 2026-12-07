// Borra los datos locales para volver a empezar con los datos iniciales.
import { rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
rmSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'datos'), { recursive: true, force: true });
console.log('Datos borrados. Al iniciar el servidor se cargan de nuevo los datos iniciales.');
