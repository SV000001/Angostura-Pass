# AngosturaPASS 3.0 — Panel de administración

## Cambios integrados

- El lanzador ubicado en `Proyecto Tesis 3.0` encuentra el proyecto mediante una ruta relativa; ya no depende de la carpeta `C:\Users\Seba\...`.
- El lanzador interno utiliza el puerto `5174`, separado del servidor general que utiliza `5173`.
- La ruta `/admin` comprueba la sesión Firebase y escucha el documento `admins/{uid}`.
- Para autorizar la interfaz se exige `rol: "admin"` y `activo: true`.
- `firestore.rules` conserva la protección previa por UID para `users/{uid}` y sus subcolecciones, permite leer el catálogo de estaciones y limita las escrituras a administradores autorizados.
- Los roles no pueden crearse ni modificarse desde la aplicación. Se gestionan manualmente en Firebase Console.

## Requisitos

El `package-lock.json` de este proyecto contiene dependencias que requieren Node.js 24.12 o superior. Se recomienda instalar una versión LTS reciente de Node.js.

## Configurar un administrador

En Cloud Firestore debe existir un documento en la colección raíz `admins`:

`admins/{UID_DE_FIREBASE}`

Campos:

- `rol`: string, valor `admin`.
- `activo`: boolean, valor `true`.

El ID del documento debe ser exactamente el UID que aparece en Firebase Authentication. Para revocar acceso, cambiar `activo` a `false` o eliminar el documento desde Firebase Console.

## Reglas Firestore

El archivo `firestore.rules`:

- Mantiene el acceso por propietario a `/users/{userId}` y sus subcolecciones, como estaba configurado en las reglas publicadas anteriormente.
- Permite `get` del documento propio en `/admins/{adminUid}` y bloquea las escrituras a esa colección desde la aplicación.
- Permite lectura pública de `/estaciones`.
- Permite crear, actualizar y eliminar estaciones solamente a un usuario con documento de administrador activo.

Revisar y probar las reglas en Firebase Console antes de pulsar Publicar. Las reglas del archivo local no se publican automáticamente.

## Abrir el administrador

1. Mantener `Abrir Administrador AngosturaPASS.bat` junto a la carpeta `AngosturaPASS_Cuentas_Firebase`.
2. Ejecutar el BAT externo.
3. Se abrirá `http://localhost:5174/admin`.
4. Iniciar sesión en AngosturaPASS con una cuenta cuyo UID tenga documento activo en `admins`.

También se puede ejecutar directamente el BAT interno desde la carpeta del proyecto.

## Ejecutar la aplicación normal

`Iniciar Servidor.bat` continúa usando el puerto `5173` para la aplicación general.

## Sincronización con Android/Capacitor

Después de modificar código web, generar los archivos compilados y sincronizarlos con Android antes de probar la aplicación nativa:

```bash
npm run build
npx cap sync android
```

## Importante

La protección de React oculta el panel a usuarios no autorizados, pero no sustituye las reglas de Firestore. Las reglas del servidor son las que impiden operaciones no autorizadas sobre las estaciones.

## Lanzadores incluidos

- `Iniciar Servidor.bat`: inicia la aplicación normal en `http://localhost:5173/`.
- `Abrir Administrador.bat`: inicia el mismo proyecto en `http://localhost:5174/admin`.
- `Proyecto Tesis 3.0/Abrir Administrador AngosturaPASS.bat`: localiza la carpeta de la aplicación de forma relativa y llama al lanzador interno.

Ambos lanzadores instalan dependencias con `npm ci` en la primera ejecución, si falta Vite, y esperan a que el servidor esté escuchando antes de abrir el navegador.
