# Entrega de implementación — cuentas y respaldo

Esta copia integra la migración de IndexedDB v1 → v2 y los archivos de la etapa de Firebase Authentication / Cloud Firestore.

**No contiene `.env.local`, `node_modules`, `dist` ni `package-lock.json`.** Son intencionales:

- `.env.local` contiene la configuración Firebase de esta aplicación y debe completarse en el computador del equipo.
- `node_modules` y `package-lock.json` se generan/actualizan con `npm install`.
- `dist` se genera con `npm run build`.

La integración depende de configurar `.env.local` y de probar la autenticación y Firestore con el proyecto real. La lógica local de visita se conserva incluso cuando Firebase no está configurado.

Consulta `README_CUENTAS_FIREBASE.md` y `PRUEBAS_CUENTAS_FIREBASE.md` antes de probar.
