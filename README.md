# ATHLETIC OS

Ecosistema personal de entrenamiento multideporte. PWA instalable en iPhone, funciona sin conexión y guarda todo en el dispositivo. Sin cuentas, sin suscripciones y sin IA de pago: el Smart Coach es un motor de reglas local.

## Puesta en marcha

```bash
npm install
npm run dev        # desarrollo en http://localhost:5173
npm test           # tests de los motores (Vitest)
npm run build      # build de producción en dist/
npm run preview    # sirve dist/ en http://localhost:4173
```

## Publicar e instalar en iPhone

1. Sube la carpeta `dist/` a cualquier hosting estático con HTTPS (Vercel, Netlify, GitHub Pages, Cloudflare Pages…). Las rutas usan `#`, así que no hace falta configurar redirecciones.
2. Abre la URL en **Safari** del iPhone → botón Compartir → **Añadir a pantalla de inicio**.
3. Se abre a pantalla completa y, tras la primera carga, funciona sin conexión.

Los datos viven en IndexedDB del dispositivo. Haz copias en **Perfil → Datos y privacidad → Exportar**.

## Estructura

Ver [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md). Resumen:

- `src/domain` — modelo de datos.
- `src/data` — catálogos: 110 ejercicios, músculos, deportes, material, 15 programas.
- `src/engine` — lógica pura y testeada: validez, XP y rangos, récords, progresión de cargas, carga y recuperación, sustituciones, generador de sesiones, planificador semanal y mensual, logros, nivel muscular.
- `src/store` — Zustand + IndexedDB, migraciones, exportar/importar, datos demo.
- `src/features` — pantallas de las 5 pestañas: Inicio, Coach, Entrenar, Progreso, Perfil.

Principio clave: solo se guardan hechos (entrenamientos, planes, registros de recuperación). XP, récords, estadísticas, rangos y mapa muscular se **calculan** a partir de ellos, así que nunca se desincronizan y no se pueden inflar con sesiones vacías.

## Estado por fases

| Fase | Estado |
|---|---|
| 1. Base: identidad, navegación, Inicio, Perfil, persistencia, ajustes | Hecho. Inicio personalizable (orden/visibilidad), tema oscuro/claro/sistema, avatar femenino/masculino. |
| 2. Entrenamiento: biblioteca, gimnasio, casa, registro, temporizadores, historial | Hecho. Series con tipo (calentamiento/drop/fallo), RPE, superseries, descanso automático, rutinas, progresión de cargas, ejercicios propios, favoritos. |
| 3. Multideporte | Hecho. Formularios propios para fútbol, running, natación, ciclismo, movilidad/recuperación y otros; calistenia y casa usan el registro por series. |
| 4. Smart Coach | Hecho (motor de reglas). Intérprete de peticiones en lenguaje natural, 3 opciones por petición, sustituir/quitar ejercicios, ajustar duración e intensidad, planes semanales y de 4 semanas, programas. |
| 5. Rendimiento | Hecho. Estadísticas por semana/mes/año con comparativas, evolución de fuerza, récords con historial, mapa muscular interactivo, XP, rangos, niveles por deporte/ejercicio, 22 insignias. |
| 6. Planificación | Hecho. Calendario día/semana/mes, mover/omitir/repetir sesiones, partidos y descansos, registro de recuperación, control de carga (sRPE, ratio agudo:crónico). |
| 7. Comunidad | Pendiente: requiere servidor. Preparado el modelo (exportable, ajuste de perfil público). |

## Identidad visual

Basada en la imagen de referencia: fondo negro/grafito, botones principales claros en forma de píldora, verde lima para estados activos y confirmación, dorado para nivel y rangos, titulares en Barlow Semi Condensed. Las "fotografías" son ilustraciones vectoriales empaquetadas con la app (escenas por deporte, figuras anatómicas femenina y masculina, emblemas de rango) para que todo funcione sin conexión. El perfil admite foto propia, guardada solo en el dispositivo.

## Pendiente y limitaciones conocidas

- **Catálogo**: 110 ejercicios definidos a mano frente al objetivo de 1.000. Las sesiones y programas se generan combinando el catálogo con reglas, no son 500 sesiones escritas una a una. Crecerá por lotes revisados.
- **Fotografía**: la referencia usa fotos de atletas; aquí son ilustraciones vectoriales porque el entorno de desarrollo no tiene acceso a bancos de imágenes. Los huecos de imagen están preparados para sustituirlas por fotos reales.
- **Imágenes de ejercicios**: se usa el mapa anatómico con los músculos implicados; no hay fotos ni ilustraciones por ejercicio.
- **Arrastrar sesiones** en el calendario funciona con ratón; en móvil se mueven con el botón "Mover".
- Unidades en libras no implementadas (todo en kg).
