# AngosturaPASS — Pasaporte Digital

Aplicación Web Progresiva (**PWA**) *Offline-First* con soporte **Android (Capacitor)** y respaldo en **Firebase**, desarrollada para el recorrido educativo del **Centro de Visitantes Angostura**.

Permite a los visitantes consultar estaciones del recorrido, identificarlas mediante códigos QR o ingreso manual, registrar visitas para obtener sellos en su Pasaporte Digital y desbloquear un álbum de 70 especies mediante mini quizzes, con respaldo opcional en la nube.

---

## Documentación principal

- 📘 **Manual de Instalación y Despliegue:** [Markdown](./MANUAL_INSTALACION.md) · [Word (.docx)](./MANUAL_INSTALACION.docx) · [PDF](./MANUAL_INSTALACION.pdf) — Requisitos, configuración de `.env.local`, ejecución local, deploy en Firebase Hosting y compilación APK Android.
- 📗 **Manual de Usuario:** [Markdown](./MANUAL_USUARIO.md) · [Word (.docx)](./MANUAL_USUARIO.docx) · [PDF](./MANUAL_USUARIO.pdf) — Guía paso a paso para visitantes (PWA, QR, álbum, pasaporte y cuentas) y administradores (`/admin`).
- 🔐 **[Configuración de cuentas Firebase](./README_CUENTAS_FIREBASE.md)** y **[Plan de pruebas](./PRUEBAS_CUENTAS_FIREBASE.md)**.
- 🛠️ **[Administración de catálogo](./README_ADMINISTRACION.md)**.

---

## Funcionalidades principales

- **Arquitectura Offline-First:** almacenamiento local con **IndexedDB** (`idb`) y precaché PWA (`vite-plugin-pwa` / Workbox) para operar sin conexión a internet en terreno.
- **Escáner QR e ingreso manual:** lectura mediante cámara (`html5-qrcode`) y respaldo manual de códigos (`ANG001`–`ANG007` y estaciones creadas en `/admin`).
- **Pasaporte Digital y Sellos:** registro de visitas por estación con fecha y progreso general del recorrido.
- **Álbum de 70 Especies y Mini Quizzes:** 5 categorías (*Aves, Peces, Anfibios y reptiles, Mamíferos, Flora*) desbloqueadas al aprobar los quizzes de cada estación.
- **Cuentas opcionales y respaldo:** registro/inicio de sesión con Correo o Google (**Firebase Authentication**), respaldo en **Cloud Firestore**, unión de progreso local y cola de sincronización offline.
- **Panel Administrativo (`/admin`):** gestión CRUD de estaciones protegida con `AdminRoute` y sincronizada en tiempo real con los dispositivos conectados.

---

## Tecnologías utilizadas

- **Frontend:** React 19, Vite 8, React Router 7.
- **PWA & Offline:** `vite-plugin-pwa` (Workbox), IndexedDB (`idb`).
- **Escáner QR:** `html5-qrcode`.
- **Backend / Nube:** Firebase Authentication, Cloud Firestore, Firebase Hosting.
- **Móvil:** Capacitor 9 (Android).

---

## Inicio rápido

```bash
# 1. Instalar dependencias
npm install

# 2. Copiar variables de entorno y completar con tu proyecto Firebase
copy .env.example .env.local

# 3. Ejecutar en modo desarrollo
npm run dev

# 4. Verificar linter y generar build de producción
npm run lint
npm run build
```

---

## Estructura principal

```text
├── android/                  # Proyecto nativo Android (Capacitor)
├── src/
│   ├── components/           # Scanner, ManualCode, StationQuiz, AccountPanel, AdminRoute, BottomNav, Banners
│   ├── context/              # AuthContext, AuthProvider, useAuth
│   ├── data/                 # Catálogo base de estaciones (stations.js), especies (species.js) y quizzes (quizzes.js)
│   ├── db/                   # Esquema y migraciones de IndexedDB
│   ├── firebase/             # Inicialización de Firebase SDK
│   ├── hooks/                # useAlbumEstado, useStations
│   ├── pages/                # Home, QrScan, StationDetail, Passport, Album, Admin
│   └── services/             # visitService, albumService, profileService, syncService, stationService, authService
├── firestore.rules           # Reglas de seguridad de Cloud Firestore
├── Abrir Administrador.bat   # Acceso directo en Windows para /admin
├── Iniciar Servidor.bat      # Acceso directo en Windows para servidor local
├── MANUAL_INSTALACION.md     # Guía técnica de instalación y despliegue
└── MANUAL_USUARIO.md         # Guía de uso para visitantes y administradores
```
