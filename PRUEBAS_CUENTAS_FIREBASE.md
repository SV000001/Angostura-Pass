# Lista de pruebas — cuentas opcionales y sincronización

Realizar estas pruebas en una copia del proyecto y con un Firebase de desarrollo.

## Antes de comenzar

- [ ] Crear `.env.local` con la configuración de la aplicación web Firebase.
- [ ] Confirmar que correo/contraseña y Google están habilitados en Authentication.
- [ ] Confirmar que las reglas de Firestore bloquean accesos a UID ajenos.
- [ ] Confirmar que `localhost` y el dominio de prueba están autorizados para Google.
- [ ] Ejecutar `npm install`, `npm run lint` y `npm run build`.
- [ ] Abrir la aplicación en el mismo origen donde existe el IndexedDB v1 si se desea probar la migración de datos antiguos.

## Perfil local

- [ ] Entrar sin iniciar sesión.
- [ ] Escanear un QR válido y registrar una estación.
- [ ] Confirmar que el sello aparece en Mi Pasaporte.
- [ ] Recargar la PWA y confirmar que la visita permanece.
- [ ] Confirmar que el recorrido no se bloquea si Firebase no está configurado.

## Registro y acceso

- [ ] Crear una cuenta con correo y contraseña.
- [ ] Cerrar y volver a abrir la aplicación: la sesión debe restaurarse.
- [ ] Cerrar sesión: el perfil activo debe volver a `visitante_local`.
- [ ] Iniciar sesión nuevamente con correo y contraseña.
- [ ] Iniciar sesión con Google mediante redirect.
- [ ] Probar recuperación de contraseña.
- [ ] Comprobar errores de credenciales inválidas y correo no válido.

## Unión de progreso local

- [ ] Registrar al menos una estación sin cuenta.
- [ ] Crear/iniciar sesión con una cuenta.
- [ ] Comprobar que la interfaz detecta progreso local no asociado a la cuenta.
- [ ] Pulsar la acción explícita para unir progreso local.
- [ ] Confirmar que el perfil de cuenta recibe las visitas y sellos.
- [ ] Cerrar sesión y confirmar que el perfil local conserva sus visitas.
- [ ] Unir el mismo progreso otra vez: no debe duplicar estaciones ni sellos.

## Sincronización

- [ ] Registrar una estación con cuenta y conexión activa; revisar el documento `users/{uid}/visitas/{id_estacion}`.
- [ ] Registrar otra estación sin conexión: debe permanecer en IndexedDB y aparecer como pendiente.
- [ ] Recuperar conexión; comprobar que se sube sin intervención adicional.
- [ ] Revisar que el mismo registro no aparezca duplicado.
- [ ] Iniciar sesión en otro dispositivo y comprobar que las visitas remotas se copian a IndexedDB.
- [ ] Probar dos dispositivos que registran la misma estación: debe conservarse una única visita por estación.
- [ ] Confirmar que un UID no puede leer o escribir documentos de otro UID.
- [ ] Aprobar un mini quiz con sesión iniciada y revisar Firestore en `users/{uid}/quizzes/{id_estacion}`.
- [ ] Cerrar sesión, iniciar en otro dispositivo con la misma cuenta y verificar que el álbum restaure las especies desbloqueadas sin repetir el quiz.
- [ ] Aprobar un quiz como visitante local, iniciar sesión en esa misma instalación y verificar que el quiz local también quede respaldado en la cuenta.
- [ ] Aprobar un quiz sin conexión, recuperar Internet y verificar que el próximo ciclo de sincronización lo suba a Firestore.

## Regresión de funcionalidades existentes

- [ ] Abrir la pantalla de Inicio y revisar las siete estaciones.
- [ ] Escanear un QR y comprobar que abre la ficha correcta.
- [ ] Confirmar que la cámara no se duplica al entrar/salir de Escanear.
- [ ] Consultar las fichas educativas y las fotografías.
- [ ] Revisar el progreso en Inicio y Mi Pasaporte.
- [ ] Confirmar que el cierre de sesión no borra estaciones, contenidos ni registros del perfil local.
