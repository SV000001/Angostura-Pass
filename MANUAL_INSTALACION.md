# Manual de Instalación y Despliegue — AngosturaPASS

Guía técnica para instalar, configurar, ejecutar y desplegar **AngosturaPASS** en entorno local, web (Firebase Hosting) y Android (Capacitor).

---

## 1. Requisitos previos

- **Node.js `24.12` o superior** (y `npm` incluido).
- **Git** para clonar y gestionar el repositorio.
- **Cuenta de Firebase** (plan Spark gratuito) con los siguientes servicios habilitados:
  - **Authentication** (proveedores *Correo/Contraseña* y *Google*).
  - **Cloud Firestore** (base de datos para catálogo `/estaciones` y respaldos `/usuarios/{uid}`).
  - **Firebase Hosting** (opcional, para publicación web con HTTPS).
- **Android Studio** (solo si se desea generar el archivo `.apk` nativo con Capacitor).

---

## 2. Instalación en entorno local

1. **Clonar el repositorio:**
   ```bash
   git clone <URL_DEL_REPOSITORIO>
   cd AngosturaPASS_Cuentas_Firebase_2.0
   ```

2. **Instalar dependencias:**
   ```bash
   npm install
   ```

3. **Configurar variables de entorno de Firebase:**
   - Copia el archivo `.env.example` y renómbralo a `.env.local`:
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
   > Si no se configura `.env.local`, la aplicación igualmente funciona en modo visitante offline usando IndexedDB.

4. **Configurar reglas de seguridad en Firestore:**
   - Despliega o copia las reglas de `firestore.rules` en tu proyecto de Firebase para proteger los documentos de usuario y el catálogo administrativo.

---

## 3. Ejecución en desarrollo (Windows)

Puedes iniciar la aplicación de forma manual por consola o usando los accesos directos `.bat` incluidos en la raíz del proyecto:

### Opción A: Con archivos `.bat` (recomendado en Windows)
- **Aplicación de visitantes (`http://localhost:5173/`):** doble clic en `Abrir Aplicacion.bat`.
- **Panel de administración (`http://localhost:5174/admin`):** doble clic en `Abrir Administrador.bat`.
- **Solo servidor local:** doble clic en `Iniciar Servidor.bat`.

### Opción B: Por terminal
```bash
npm run dev
```

---

## 4. Verificación y compilación de producción (PWA)

Antes de publicar, verifica el linter y genera la carpeta `dist/`:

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

El lector de códigos QR mediante cámara requiere un **contexto seguro (`https://`)** en dispositivos móviles.

1. Inicia sesión en Firebase CLI e inicializa (si aún no está vinculado):
   ```bash
   npx firebase-tools login
   ```
2. Compila y publica la aplicación:
   ```bash
   npm run build
   npx firebase-tools deploy --only hosting,firestore:rules
   ```

---

## 6. Compilación de aplicación Android (Capacitor)

El proyecto incluye la carpeta `android/` configurada con Capacitor:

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
