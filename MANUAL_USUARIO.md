# Manual de Usuario — AngosturaPASS

Guía de uso para **Visitantes** y **Administradores** de **AngosturaPASS — Pasaporte Digital** del Centro de Visitantes Angostura.

---

## Parte 1: Guía para el Visitante

### 1. Acceso e instalación en el celular (PWA)
- **Desde el navegador:** abre la URL publicada de AngosturaPASS en **Chrome** (Android) o **Safari** (iOS).
- **Instalar como aplicación:**
  - **Android (Chrome):** toca el aviso *«Instala AngosturaPASS»* o el menú `⋮` → **Agregar a la pantalla principal / Instalar app**.
  - **iOS (Safari):** toca el botón **Compartir (↑)** → **Agregar al inicio**.
- **Funcionamiento Offline:** tras la primera carga, las estaciones, fichas educativas, quizzes y el álbum quedan almacenados localmente para funcionar en sectores del sendero sin conexión a internet. Cuando no hay red, la app muestra un aviso en la parte superior indicando que el modo sin conexión está activo.

### 2. Pantalla principal (`Recorrido`)
- Muestra la barra de progreso con la cantidad de **estaciones visitadas** respecto al total del recorrido.
- Incluye el acceso directo **📷 Escanear QR de una estación**.
- Lista todas las estaciones del recorrido (`ANG001` a `ANG007`, más las que agregue el administrador), indicando cuáles están en estado **Listo** y cuáles **Pendiente**.
- Al visitar todas las estaciones aparece el banner **¡Recorrido completo!** para presentar tu pasaporte al personal del Centro de Visitantes.

### 3. Escanear códigos QR o ingresar código manual
1. Toca **Escanear** en la barra de navegación inferior (o **📷 Escanear QR de una estación** en el inicio).
2. Concede el permiso de **Cámara** cuando el navegador lo solicite.
   - *Nota en Android:* si aparece `NotAllowedError: Permission denied`, verifica en **Ajustes → Aplicaciones → Chrome → Permisos → Cámara** que el permiso esté activo y que el sitio no esté bloqueado en la configuración de Chrome.
3. Enfoca el código QR ubicado en la señalética de la estación.
4. **Ingreso manual alternativo:** si el código QR está dañado o no puede leerse, toca **🔢 Ingresar código manualmente** e introduce el código impreso (por ejemplo, `ANG001`).

### 4. Ficha de estación y registro de visita
- Al identificar una estación mediante QR o código manual, se abre su ficha educativa con:
  - Categoría, nombre y código de estación.
  - Especie destacada (nombre común, nombre científico, características, hábitat, alimentación, referencia en el entorno, estado de conservación y dato adicional).
  - Galería de fotografías de referencia (en estaciones con galería disponible).
- Toca **🏅 Registrar visita y obtener sello** para guardar la visita en tu perfil activo y sumar el sello al Pasaporte Digital.

### 5. Mini Quiz y Álbum de Especies
- Una vez registrada la visita en una estación, se habilita su **Mini quiz de 3 preguntas**.
- Al aprobar con al menos **2 aciertos** (puedes reintentar las veces que quieras), se desbloquean nuevas especies en tu **Álbum** (hasta 70 especies en total).
- En la pestaña **Álbum** puedes:
  - Ver tu progreso de especies desbloqueadas.
  - Buscar especies desbloqueadas por nombre común o científico.
  - Filtrar por estado (**Todas**, **Desbloqueadas**) o por categoría (**Aves**, **Peces**, **Anfibios y reptiles**, **Mamíferos**, **Flora**).
  - Tocar cualquier tarjeta para abrir su ficha completa o ver pistas para desbloquearla.

### 6. Pasaporte Digital y Cuenta Opcional
- En la pestaña **Pasaporte** visualizas tu colección de sellos obtenidos (con fecha) y los pendientes.
- **Modo visitante local:** no exige registro; las visitas, sellos y álbum se guardan en IndexedDB del dispositivo.
- **Cuenta opcional (Firebase):** puedes crear una cuenta con **correo y contraseña** o iniciar sesión con **Google** para respaldar tu progreso en la nube y recuperarlo en otro teléfono.
  - Si ya tenías visitas guardadas localmente antes de iniciar sesión, la app te permite **unir el progreso local a tu cuenta** sin borrar el pasaporte local.
  - Si estás sin conexión, los cambios quedan pendientes y se sincronizan automáticamente al recuperar internet (o pulsando **Sincronizar ahora**).

---

## Parte 2: Guía para el Administrador

### 1. Acceso al Panel Administrativo
- Ingresa a la ruta `/admin` en el navegador o ejecuta `Abrir Administrador.bat` en Windows (`http://localhost:5174/admin`).
- Inicia sesión con las credenciales de administrador autorizadas en Firebase.

### 2. Gestión de Estaciones
Desde `/admin` puedes administrar el catálogo de estaciones del recorrido:
- **Crear estación:** completa código (ej. `ANG008`), nombre, categoría (`Flora`, `Fauna`, `Energía`), descripción y datos de ficha educativa.
- **Editar estación:** modifica información o estado de estaciones existentes.
- **Eliminar estación:** retira estaciones del catálogo.
- **Sincronización en tiempo real:** los cambios guardados en `/admin` se almacenan en Cloud Firestore y se actualizan automáticamente en los dispositivos de los visitantes conectados.
