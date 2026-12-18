# Validación de esta entrega

Se realizaron estas comprobaciones sobre el código actualizado:

- ESLint: sin errores (`node node_modules/eslint/bin/eslint.js .`).
- Rutas de importación relativas: comprobadas en el proyecto fuente.
- ZIP de entrega: se comprobará su integridad después de generarlo.

No se completó una compilación de producción en este entorno: el `node_modules` incluido en el ZIP original es de Windows y Vite/Rolldown no encontró su binding nativo para Linux. Esto es una limitación del entorno de validación, no un error de compilación confirmado. En el equipo Windows, ejecuta `npm run build` después de copiar los archivos y publicar las reglas que correspondan.

Tampoco se realizó una prueba conectada al proyecto Firebase real. Se debe probar el respaldo y la recuperación de quizzes con las instrucciones de `PRUEBAS_CUENTAS_FIREBASE.md`.

El paquete de entrega excluye `node_modules`, `dist` y `.env.local`. Conserva tu `.env.local` actual por separado y cópialo a la raíz del nuevo proyecto.
