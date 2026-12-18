# AngosturaPASS — Pasaporte Digital

Aplicación Web Progresiva (**PWA**) *Offline-First* con soporte **Android (Capacitor)** y respaldo en **Firebase**, desarrollada para guiar el recorrido educativo del **Centro de Visitantes Angostura**.

Permite a los visitantes orientarse con un mapa referencial offline, escanear códigos QR (o ingresar códigos manuales) en cada estación, consultar fichas educativas bilingües (**Español / Inglés**), registrar sellos en su Pasaporte Digital y desbloquear un álbum de 70 especies mediante mini quizzes.

---

## Documentación principal

- 📘 **Manual de Instalación y Despliegue:** [Markdown](./MANUAL_INSTALACION.md) · [Word (.docx)](./MANUAL_INSTALACION.docx) · [PDF](./MANUAL_INSTALACION.pdf) — Requisitos, configuración de `.env.local`, ejecución local, deploy en Firebase Hosting y compilación APK Android.
- 📗 **Manual de Usuario:** [Markdown](./MANUAL_USUARIO.md) · [Word (.docx)](./MANUAL_USUARIO.docx) · [PDF](./MANUAL_USUARIO.pdf) — Guía paso a paso para visitantes (PWA, mapa, QR, álbum, pasaporte, ES/EN) y administradores (`/admin`).
- 🔐 **[Configuración y pruebas de cuentas Firebase](./README_CUENTAS_FIREBASE.md)** y **[Plan de pruebas](./PRUEBAS_CUENTAS_FIREBASE.md)**.
- 🛠️ **[Administración de catálogo](./README_ADMINISTRACION.md)**.

---

## Funcionalidades destacadas

- **Arquitectura Offline-First:** almacenamiento local con **IndexedDB** (`idb`) y precaché PWA (`vite-plugin-pwa` / Workbox) para operar sin cobertura móvil en senderos.
- **Mapa referencial offline (`TrailMap`):** visualización del recorrido con estado de estaciones visitadas y pendientes, y acceso directo a cada ficha.
- **Bilingüe (`ES` / `EN`):** selector de idioma en tiempo real para interfaz, estaciones, fichas, quizzes y álbum de especies.
- **Escáner QR y respaldo manual:** lectura mediante cámara (`html5-qrcode`) e ingreso manual de códigos (`ANG001`–`ANG007` y estaciones creadas en `/admin`).
- **Pasaporte Digital y Álbum de Especies:** 70 especies organizadas por categoría y desbloqueadas al aprobar los mini quizzes de cada estación.
- **Cuentas opcionales y sincronización:** registro/inicio de sesión con Correo o Google (**Firebase Auth**), respaldo en **Cloud Firestore** y cola de sincronización offline.
- **Panel Administrativo (`/admin`):** gestión CRUD de estaciones sincronizada en tiempo real con los dispositivos.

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
│   ├── components/           # TrailMap, Scanner, ManualCode, StationQuiz, AccountPanel, LanguageToggle
│   ├── context/              # AuthContext y LanguageProvider (ES / EN)
│   ├── data/                 # Catálogo base de estaciones, especies (70) y quizzes
│   ├── db/                   # Esquema y migraciones de IndexedDB
│   ├── firebase/             # Inicialización de Firebase SDK
│   ├── i18n/                 # Diccionarios de interfaz y contenido en inglés
│   ├── pages/                # Home, QrScan, StationDetail, Passport, Album, Admin
│   └── services/             # VisitService, AlbumService, ProfileService, SyncService, StationService
├── firestore.rules           # Reglas de seguridad de Cloud Firestore
├── MANUAL_INSTALACION.md     # Guía técnica de instalación y despliegue
└── MANUAL_USUARIO.md         # Guía de uso para visitantes y administradores
```
