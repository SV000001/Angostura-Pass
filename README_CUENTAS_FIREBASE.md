# AngosturaPASS — Cuentas opcionales y respaldo Firebase

Esta etapa incorpora registro e inicio de sesión con correo/contraseña y Google, además de sincronización del Pasaporte Digital con Cloud Firestore.

## Qué se agregó

- `src/firebase/firebase.js`: inicialización del SDK modular de Firebase a partir de variables de entorno.
- `src/services/authService.js`: crear cuenta, iniciar sesión, Google mediante redirect, restablecer contraseña y cerrar sesión.
- `src/context/AuthProvider.jsx`: observa la sesión de Firebase, activa el perfil local o el perfil de cuenta y programa sincronizaciones.
- `src/context/useAuth.js`: hook para consultar la sesión y el estado de respaldo.
- `src/services/syncService.js`: fusiona visitas y quizzes locales/remotos por estación, conserva la primera fecha de visita y recupera ambos progresos en IndexedDB.
- El Álbum respalda las aprobaciones de mini quizzes en `users/{uid}/quizzes/{id_estacion}`. También incorpora aprobaciones del perfil local al sincronizar una cuenta.
- `src/components/AccountPanel.jsx`: interfaz de cuenta opcional dentro de Mi Pasaporte.
- `src/services/visitService.js`: registra una operación pendiente cuando la visita corresponde a un perfil de cuenta.
- `src/db/db.js`: migración de IndexedDB v1 a v2, con perfiles y cola de sincronización.
- `firestore.rules`: ejemplo de reglas más específicas para el esquema que utiliza esta implementación.

## Comportamiento previsto

1. Sin cuenta, la aplicación trabaja con el perfil local `visitante_local`. El recorrido, el escáner y los sellos no requieren Internet.
2. Al iniciar sesión, se activa el perfil asociado al UID de Firebase y se intenta recuperar su progreso remoto.
3. Si existen visitas en el perfil local, la aplicación muestra una acción explícita para unirlas a la cuenta. No se mezclan automáticamente.
4. Las visitas hechas con una cuenta se guardan primero en IndexedDB y se agregan a `cola_sincronizacion`.
5. Al recuperar conexión, la aplicación respalda las visitas pendientes y obtiene las visitas que estuvieran guardadas en otro dispositivo.
6. Cerrar sesión vuelve al perfil local. Los registros del perfil de cuenta permanecen en el dispositivo y en Firestore.
7. Las aprobaciones de mini quizzes se guardan primero en IndexedDB y se respaldan en Firestore cuando hay una cuenta autenticada. Al iniciar sesión en otro dispositivo se recuperan junto con las visitas.

La fusión es idempotente por `id_estacion`: una estación representa un solo sello por pasaporte. Si dos dispositivos registran la misma estación, se conserva la fecha de primera visita más antigua.

## Configurar la conexión web de Firebase

1. En la raíz del proyecto, copia `.env.example` y renombra la copia como `.env.local`.
2. Desde Firebase Console, abre **Configuración del proyecto → General → Tus aplicaciones → AngosturaPASS-PWA → Configuración del SDK**.
3. Copia los valores de `apiKey`, `authDomain`, `projectId`, `appId` y, si aparece, `messagingSenderId` a las variables `VITE_FIREBASE_*` de `.env.local`.
4. No incluyas claves de cuenta de servicio, claves privadas ni credenciales administrativas en el frontend.
5. Reinicia Vite después de crear o modificar `.env.local`.

Si no existe `.env.local`, AngosturaPASS sigue funcionando como visitante local y el panel indica que falta configurar Firebase.

## Dominios autorizados para Google

El proyecto Firebase fue creado recientemente. En proyectos nuevos, `localhost` puede no venir autorizado por defecto. Antes de probar el acceso Google en el servidor local:

1. Firebase Console → Authentication → Configuración / Settings.
2. Busca **Dominios autorizados**.
3. Agrega `localhost` (sin `http://` ni número de puerto).
4. Para producción, agrega el dominio HTTPS real donde se publique la PWA.

La autenticación de Google utiliza el flujo de redirección para mejorar la compatibilidad con navegadores móviles. Firebase documenta el manejo de sesión mediante `onAuthStateChanged` y los dominios autorizados en su documentación oficial.

## Instalar y ejecutar

Este paquete no incluye `node_modules` ni una compilación `dist`. Instala las dependencias desde la raíz del proyecto:

```bash
npm install
npm run lint
npm run dev
```

Se incluye `package.json` con `firebase` como dependencia. Ejecuta `npm install` para generar/actualizar `package-lock.json` en tu equipo; no uses `npm ci` antes de actualizar ese archivo de bloqueo.

## Estructura remota en Firestore

```text
users/{uid}
  uid
  correo
  nombre
  proveedor
  schemaVersion
  ultimo_respaldo

users/{uid}/visitas/{id_estacion}
  id_estacion
  codigo
  nombre
  categoria
  emoji
  fecha

users/{uid}/quizzes/{id_estacion}
  id_estacion
  aprobado
  aciertos
  total
  actualizado_en
```

No se suben contraseñas, tokens ni contenido educativo. Los contenidos y el catálogo de estaciones permanecen en el proyecto local de la PWA.

## Reglas de Firestore

En Firebase Console ya se publicaron previamente reglas que restringen el acceso a documentos bajo `/users/{uid}` al usuario autenticado cuyo UID coincide con `{uid}`. Esas reglas de propietario son compatibles con las rutas que usa este código.

Las reglas de propietario que ya se publicaron previamente, con permiso para las subcolecciones bajo `/users/{uid}`, también cubren `quizzes`; en ese caso no hace falta cambiar las reglas actuales. El archivo `firestore.rules` incluido en este paquete es la variante más específica y ahora contempla tanto `visitas` como `quizzes`. Si en Firebase Console tienes publicada una versión estricta anterior que solo define `/visitas`, reemplázala por este archivo y pulsa **Publicar**. No uses reglas abiertas de prueba.

## Verificación manual

1. Abre Mi Pasaporte como visitante sin cuenta: debe seguir funcionando y no mostrar un bloqueo de acceso.
2. Crea una cuenta con correo/contraseña o inicia sesión con Google.
3. Comprueba que Mi Pasaporte muestre el correo de la cuenta y el estado del respaldo.
4. Si el perfil local tiene visitas que la cuenta aún no tiene, utiliza **Unir progreso local a mi cuenta**. Comprueba que el pasaporte de cuenta reciba esas visitas y que el perfil local siga conservado.
5. Registra otra estación con conexión. Comprueba que el estado de respaldo se actualice.
6. Desactiva Internet, registra una visita con la cuenta y confirma que se almacene localmente y quede pendiente.
7. Recupera Internet. Comprueba que el respaldo se complete automáticamente.
8. Abre la PWA en otro dispositivo, inicia sesión con la misma cuenta y verifica que recupere las visitas y los quizzes aprobados.
9. En Firestore, revisa que cada aprobación aparezca bajo `users/{uid}/quizzes/{id_estacion}`. La colección se crea automáticamente al sincronizar el primer quiz; no debes crearla manualmente.
9. Cierra sesión: la aplicación debe volver al perfil local sin mezclarlo con la cuenta.

## Límites de esta etapa

- La recuperación en un segundo teléfono necesita conexión durante el inicio de sesión y la primera descarga del respaldo.
- La sincronización no se puede verificar hasta completar `.env.local`, ejecutar el proyecto y probarlo con el Firebase real.
- El borrado de cuenta desde la interfaz y la vinculación avanzada de dos proveedores a un mismo UID no están incluidos en esta etapa.
- La cámara QR, la interfaz general y las fichas educativas se conservan; no se han modificado para esta función.
