# Cambios aplicados — Flujo QR directo de AngosturaPASS

## Nuevo flujo
1. El visitante abre el escáner general desde Inicio o desde la navegación inferior.
2. Lee el QR de una estación.
3. La aplicación busca el código en el catálogo y abre automáticamente la ficha correspondiente.
4. El visitante consulta la información y confirma «Registrar visita y obtener sello».
5. La visita y el sello se guardan en una sola transacción de IndexedDB.

El ingreso manual del código se conserva como contingencia.

## Archivos modificados
- `src/App.jsx`: nueva ruta `/escanear`.
- `src/pages/Home.jsx`: acceso principal al escáner desde Inicio.
- `src/components/BottomNav.jsx`: acceso al escáner desde la navegación inferior.
- `src/components/Scanner.jsx`: evita reiniciar la cámara en cada render y evita procesar múltiples lecturas consecutivas.
- `src/pages/StationDetail.jsx`: muestra la ficha y permite registrar únicamente después de identificar la estación.
- `src/services/visitService.js`: guarda visita y sello en una misma transacción.
- `src/components/InstallBanner.jsx`: corrige la inicialización del aviso de instalación para cumplir las reglas actuales de React Hooks.
- `src/components/ManualCode.jsx`: elimina una directiva ESLint para una regla que no está instalada.
- `src/index.css`: estilos para la nueva pantalla y botones de escaneo.
- `README.md`: documentación del flujo y comandos de ejecución.

## Archivos nuevos
- `src/pages/QrScan.jsx`: pantalla de escaneo general y alternativa manual.
- `src/services/stationLookup.js`: identificación de estación por código `ANG###`.

## Comprobaciones realizadas
- ESLint: correcto, sin errores.
- Prueba de búsqueda: `ANG001`, `ANG002`, `ANG003`, código dentro de URL, código inexistente y entrada vacía.
- Build de producción: no ejecutado en este entorno, porque el archivo original trae el binding nativo de Rolldown para Windows y la revisión se realiza en Linux. En Windows, instalar dependencias con `npm ci` y ejecutar `npm run build`.

## Nota para pruebas en dispositivo
La cámara requiere permiso del navegador y un contexto seguro (HTTPS en despliegue o localhost en desarrollo).


## Catálogo de estaciones ampliado

Se incorporaron cuatro entradas temáticas (ANG004–ANG007) basadas en las fichas educativas aportadas por el equipo. Son propuestas de contenido; su ubicación real y sus códigos QR físicos deben validarse con el Centro antes de imprimir señalética. En modo desarrollo, la ficha muestra un aviso visible para recordar esta validación.
