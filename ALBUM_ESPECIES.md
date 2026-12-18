# Álbum de especies (pestaña nueva)

Ruta: `/album` · Botón "Álbum" 🦋 en la barra inferior, a la derecha de Pasaporte.
Ámbito: Embalse y Parque Angostura de Colbún (Santa Bárbara y Quilaco, Región del Biobío) y su entorno.

## Desbloqueo (visita + mini quiz → 5 temáticas + 5 sorpresa por estación)
Una estación queda completada al **registrar la visita (sello) y aprobar su mini quiz**. Entonces se desbloquean 10 especies del álbum:
- **5 temáticas**: fijas, definidas con el campo `estacion` de cada especie en `species.js`
  (1 Flora · 2 Fauna · 3 Energía/peces · 4 Aves acuáticas · 5 Bosque y pradera · 6 Pajonal y matorral · 7 Orillas de humedal).
- **5 sorpresa**: las 35 especies sin `estacion` se mezclan con una semilla propia de cada perfil y se reparten
  5 por estación. No se guarda nada: se recalcula siempre igual a partir de las visitas.
  Cuentas con sesión → mismo resultado en todos los dispositivos. Perfil local → semilla guardada en el dispositivo.
- Completando las 7 estaciones queda el álbum completo (70/70).
- Las especies bloqueadas se ven como "Especie misteriosa" con pista de estación y de hábitat.
- Al abrir el Álbum aparece el aviso "¡Nuevas especies!" y la barra inferior muestra una insignia con las nuevas.
- **Modo demo**: tocar 5 veces seguidas el título "Álbum Angostura" desbloquea todo (para presentar); repetir para salir.

## Mini quiz por estación
- 3 preguntas de alternativas por estación (7 estaciones = 21 preguntas) en `src/data/quizzes.js`. Se aprueba con 2 aciertos
  (`QUIZ_ACIERTOS_MINIMOS`) y se puede reintentar sin límite; las opciones se mezclan en cada intento y se muestran las explicaciones.
- Se responde en la ficha de la estación, después de registrar la visita (componente `src/components/StationQuiz.jsx`).
- El quiz aprobado se guarda primero en el dispositivo (tienda `configuracion` de IndexedDB). Si hay una cuenta iniciada, también se respalda en
  `users/{uid}/quizzes/{id_estacion}` de Cloud Firestore. Al iniciar sesión en otro dispositivo, las aprobaciones se recuperan en IndexedDB y el álbum
  vuelve a desbloquear las especies sin repetir los quizzes. Las aprobaciones del perfil local también se incorporan al respaldo de la cuenta durante la sincronización.
- Si una estación no tiene quiz en `quizzes.js`, cuenta como aprobada (no bloquea sus especies).
- IMPORTANTE: las preguntas de las estaciones 1 a 3 usan datos generales del Parque; ajústalas a lo que dicen los paneles físicos.
- El Álbum avisa de los quizzes pendientes con enlaces directos a cada estación.

## Archivos
- `src/data/species.js`  → las 70 especies y su información (editable).
- `src/pages/Album.jsx`  → pantalla (progreso, buscador, filtros, cartas bloqueadas, ficha, aviso de nuevas).
- `src/services/albumService.js` → reglas de desbloqueo (semilla, reparto, modo demo, especies vistas y guardado local del quiz aprobado).
- `src/services/syncService.js` → fusiona y respalda las aprobaciones en Firestore junto con las visitas.
- `firestore.rules` → permite al dueño de la cuenta leer y escribir los resultados aprobados de sus quizzes.
- `src/hooks/useAlbumEstado.js`  → estado del álbum; se actualiza solo al registrar visitas o cambiar de perfil.
- `src/pages/StationDetail.jsx`  → muestra el mini quiz y el aviso de especies por desbloquear.
- `src/components/StationQuiz.jsx` y `src/data/quizzes.js` → mini quiz y sus preguntas.
- `src/assets/album/`    → fotos. Nombre del archivo = `slug` de la especie (ej. `pato-real.webp`).
- `src/index.css`        → estilos al final (sección "ÁLBUM DE ESPECIES").
- `src/App.jsx`, `src/components/BottomNav.jsx` → ruta, botón e insignia de especies nuevas.

## Composición (70)
Aves 32 · Peces 9 · Mamíferos 9 · Flora 16 · Anfibios y reptiles 4

## Nivel de registro (campo `registro`)
- `angostura` (61): nombrada en fuentes sobre Angostura (Colbún, EIA 2008, censo de aves BioAmérica 2019,
  Cuenta Pública 2026, Centro de Avistamiento, Sendero Huequecura, fichas del proyecto).
- `zona` (9): propia de la precordillera del Biobío / valle del Huequecura, sin registro nombrado en Angostura.
  Son 3 mamíferos referidos en el Huequecura (zorro culpeo, puma, pudú) y 6 por confirmar
  (zorro chilla, guiña, chingue, quique, monito del monte, coipo). Confirmar con el Centro o reemplazar.
La ficha muestra la fuente de cada especie.

## Fotos
Guarda la imagen en `src/assets/album/<slug>.webp` (también .jpg/.jpeg/.png). Se detecta sola.
Ya incluidas: garza-grande, loica, carpinterito, codorniz-californiana.

## Pendiente
- Validar listado y datos con el Centro de Visitantes (ojalá con su listado oficial de especies).
- Identificación a nivel de especie: "tagua", "yeco (cormorán)" y "pimpollo" las reportan las fuentes con nombre común;
  la especie científica asignada es la más probable.
