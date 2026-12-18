# Manual de Usuario — AngosturaPASS

Guía de uso para **Visitantes** y **Administradores** de la aplicación **AngosturaPASS — Pasaporte Digital**.

---

## Parte 1: Guía para el Visitante

### 1. Acceso e instalación en el celular (PWA)
- **Desde el navegador:** abre la URL publicada de AngosturaPASS en **Chrome** (Android) o **Safari** (iOS).
- **Instalar como aplicación:**
  - **Android (Chrome):** toca el banner *«Instala AngosturaPASS»* o el menú `⋮` → **Agregar a la pantalla principal / Instalar app**.
  - **iOS (Safari):** toca el botón **Compartir (↑)** → **Agregar al inicio**.
- **Uso sin internet (Offline):** tras la primera apertura, el mapa, las estaciones, los quizzes y el álbum quedan guardados en el dispositivo para funcionar incluso en zonas del sendero sin cobertura móvil.

### 2. Cambio de idioma (ES / EN)
- En la esquina superior derecha encontrarás el selector **`ES | EN`**.
- Al cambiar entre **Español** e **Inglés**, se traducen automáticamente la interfaz, el mapa, las fichas educativas, los mini quizzes y el álbum de especies sin perder tu progreso.

### 3. Pantalla principal (`Recorrido`) y Mapa Referencial
- Muestra tu barra de progreso general (`estaciones visitadas / total`).
- Incluye el **Mapa referencial offline** del sendero, donde puedes ver las estaciones **recorridas (✓ verde)** y **pendientes**, y tocar cualquier marcador para abrir su ficha.
- Debajo del mapa aparece el listado completo de estaciones.

### 4. Escanear códigos QR o ingresar código manual
1. Toca **Escanear** en la barra inferior (o el botón **📷 Escanear QR de una estación** en el inicio).
2. Si es la primera vez, acepta el permiso de **Cámara** cuando el navegador lo solicite.
   - *Nota en Android:* si aparece *Permission denied*, revisa en **Ajustes → Aplicaciones → Chrome → Permisos → Cámara** que el acceso esté permitido y que el sitio no esté bloqueado en Chrome.
3. Apunta al código QR de la señal física de la estación.
4. **Si el QR está dañado o no se puede leer:** toca **🔢 Ingresar código manualmente** e introduce el código impreso (por ejemplo, `ANG001`).

### 5. Registrar visita y obtener sello
- Al identificar la estación desde el escáner (QR o código manual), verás su ficha educativa completa (especie destacada, hábitat, alimentación, conservación y galería).
- Toca **🏅 Registrar visita y obtener sello** para guardar tu visita y sumar el sello a tu Pasaporte Digital.

### 6. Mini Quiz y Álbum de Especies
- Luego de registrar la visita en una estación, se habilita su **Mini quiz de 3 preguntas**.
- Al aprobar con al menos **2 respuestas correctas** (puedes reintentar las veces que quieras), desbloquearás nuevas especies en tu **Álbum** (hasta 70 especies en total).
- En la pestaña **Álbum** puedes filtrar por categoría (*Aves, Peces, Anfibios y reptiles, Mamíferos, Flora*), buscar especies desbloqueadas y tocar cada tarjeta para leer su ficha.

### 7. Pasaporte Digital y Respaldo en la Nube (Opcional)
- En la pestaña **Pasaporte** puedes revisar tu colección de sellos y fechas de visita.
- **Modo visitante local:** no requiere registro; todo se guarda en el dispositivo.
- **Cuenta opcional (Firebase):** puedes registrarte con correo o Google para respaldar tu progreso en la nube y recuperarlo si cambias de teléfono. Si ya tenías visitas locales antes de iniciar sesión, la app te ofrecerá **unir tu progreso local a tu cuenta**.

---

## Parte 2: Guía para el Administrador

### 1. Acceso al Panel de Administración
- Abre la ruta `/admin` en el navegador o ejecuta `Abrir Administrador.bat` en Windows (`http://localhost:5174/admin`).
- Inicia sesión con una cuenta autorizada como administrador en Firebase.

### 2. Gestión de Estaciones
Desde `/admin` puedes administrar el catálogo de estaciones del recorrido:
- **Crear estación:** define código (ej. `ANG008`), nombre, categoría (`Flora`, `Fauna`, `Energía`), descripción y ficha educativa.
- **Editar estación:** actualiza textos o estado de cualquier estación existente.
- **Eliminar estación:** retira estaciones que ya no formen parte del recorrido.
- **Sincronización automática:** los cambios realizados en `/admin` se guardan en Cloud Firestore y se reflejan automáticamente en los dispositivos de los visitantes conectados.
