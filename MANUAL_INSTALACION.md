# Manual de Instalación y Despliegue — AngosturaPASS

Guía técnica para instalar, configurar, ejecutar y desplegar **AngosturaPASS** en entorno local, web (Firebase Hosting) y Android (Capacitor).

---

## 1. Requisitos previos

- **Node.js `24.12` o superior** (con `npm` incluido).
- **Git** para clonar y gestionar el repositorio.
- **Cuenta de Firebase** (plan Spark gratuito) con los siguientes servicios habilitados:
  - **Authentication** (proveedores *Correo/Contraseña* y *Google*).
  - **Cloud Firestore** (catálogo de `/estaciones` y respaldos de `/usuarios/{uid}`).
  - **Firebase Hosting** (para publicación web con HTTPS).
- **Android Studio** (solo si se desea generar el archivo `.apk` nativo con Capacitor).

---

## 2. Instalación en entorno local

1. **Clonar el repositorio:**
   ```bash
   git clone https://github.com/SV000001/Angostura-Pass.git
   cd Angostura-Pass
   ```

2. **Instalar dependencias:**
   ```bash
   npm install
   ```

3. **Configurar variables de entorno de Firebase:**
   - Copia `.env.example` y renómbralo a `.env.local`:
     ```bash
     copy .env.example .env.local
     ```
   - Completa `.env.local` con las credenciales públicas de tu aplicación web de Firebase:
     ```env
     VITE_FIREBASE_API_KEY=...
     VITE_FIREBASE_AUTH_DOMAIN=...
     VITE_FIREBASE_PROJECT_ID=...
     VITE_FIREBASE_STORAGE_BUCKET=...
     VITE_FIREBASE_MESSAGING_SENDER_ID=...
     VITE_FIREBASE_APP_ID=...
     ```
   > **Importante:** `.env.local` está incluido en `.gitignore` y **no** debe subirse a GitHub.  
   > Si no se configura `.env.local`, la aplicación sigue funcionando en modo visitante local usando IndexedDB.

4. **Configurar reglas de seguridad en Firestore:**
   - Despliega o copia el contenido de `firestore.rules` en tu proyecto de Firebase para proteger los documentos de usuario y restringir la edición del catálogo administrativo.

---

## 3. Ejecución en desarrollo (Windows)

Puedes iniciar la aplicación mediante los archivos `.bat` incluidos en la raíz del proyecto o directamente por terminal:

### Opción A: Con archivos `.bat`
- **Servidor de la aplicación (`http://localhost:5173/`):** doble clic en `Iniciar Servidor.bat` (también muestra la IP de red local para pruebas en el mismo Wi-Fi).
- **Panel de administración (`http://localhost:5174/admin`):** doble clic en `Abrir Administrador.bat`.

### Opción B: Por terminal
```bash
npm run dev
```

---

## 4. Verificación y compilación de producción (PWA)

Antes de publicar, ejecuta el linter y genera la versión de producción en `dist/`:

```bash
npm run lint
npm run build
```

Para previsualizar localmente la versión compilada:
```bash
npm run preview
```

---

## 5. Despliegue en Firebase Hosting (HTTPS)

El lector de códigos QR con cámara requiere un **contexto seguro (`https://`)** en dispositivos móviles.

1. Inicia sesión en Firebase CLI:
   ```bash
   npx firebase-tools login
   ```
2. Compila y publica la aplicación junto con las reglas de Firestore:
   ```bash
   npm run build
   npx firebase-tools deploy --only hosting,firestore:rules
   ```

---

## 6. Compilación de aplicación Android (Capacitor)

El proyecto incluye la carpeta `android/` configurada con Capacitor 9 (`appId: cl.angostura.pass`):

1. Genera el build web actualizado y sincroniza con Android:
   ```bash
   npm run build
   npx cap sync android
   ```
2. Abre el proyecto en Android Studio:
   ```bash
   npx cap open android
   ```
3. Desde Android Studio ejecuta **Build → Build Bundle(s) / APK(s) → Build APK(s)** para generar el instalador `.apk`.
