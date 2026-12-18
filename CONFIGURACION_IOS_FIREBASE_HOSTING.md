# AngosturaPASS 3.0 — PWA iOS y Firebase Hosting

Esta versión integra los recursos de PWA/iOS y la configuración local de Firebase Hosting.

## Cambios integrados

- `index.html`: metadatos de iOS, `apple-touch-icon` de 180×180 y viewport con `viewport-fit=cover`.
- `public/icons/icon-192.png`: PNG real de 192×192 para el manifiesto PWA.
- `public/icons/icon-512.png`: PNG real de 512×512 para el manifiesto PWA.
- `public/icons/apple-touch-icon.png`: PNG real de 180×180 para la pantalla de inicio de iPhone.
- `firebase.json`: Hosting publica `dist` y redirige rutas SPA a `index.html`.
- `src/components/AdminRoute.jsx`: incluye la corrección de ESLint de la versión que ya compiló localmente.

`vite.config.js` ya generaba el manifiesto PWA y ya hace referencia a los iconos `icon-192.png` e `icon-512.png`; por eso no fue necesario modificarlo.

## Configuración pendiente de Firebase Hosting

La configuración local de Hosting quedó preparada, pero no se ha seleccionado ni publicado ningún proyecto Firebase desde este paquete.

Desde esta carpeta (la misma donde está `package.json`), ejecutar:

```bash
firebase login
firebase use --add
```

Seleccionar el mismo proyecto Firebase que utiliza `.env.local` y guardar el alias como `default`. Esto genera `.firebaserc` localmente. No se incluye un `.firebaserc` inventado.

Luego:

```bash
npm run lint
npm run build
firebase deploy --only hosting
```

El comando `firebase deploy --only hosting` publica solamente Hosting. No publica las reglas de Firestore.

## Importante

- No reemplazar `.env.local` con `.env.example` ni compartirlo públicamente.
- No ejecutar `firebase deploy` sin `--only hosting` en esta etapa.
- Antes de usar la autenticación Google en el dominio publicado, revisar Authentication → Settings → Authorized domains y la configuración del dominio `authDomain`/redirect handler de Firebase Auth.
- La cámara y el funcionamiento offline deben validarse desde un iPhone real después de publicar mediante HTTPS.
- Esta configuración no confirma que el sitio ya esté desplegado ni que iOS haya sido probado.
