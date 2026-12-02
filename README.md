# ATHLETIC OS

Ecosistema personal de entrenamiento multideporte. PWA instalable en iPhone, funciona sin conexión y guarda todo en el dispositivo. Sin cuentas, sin suscripciones y sin IA de pago: el Smart Coach es un motor de reglas local.

## App en línea

**https://athletic-os-eight.vercel.app**

Instalar en iPhone: abrir en **Safari** → botón Compartir → **Añadir a pantalla de inicio**. Se abre a pantalla completa, sin barra del navegador, sin zoom y funciona sin conexión.
En Android (Chrome): menú ⋮ → **Instalar aplicación**.

Se publica sola en Vercel con cada `git push` a la rama principal.

## Puesta en marcha

```bash
npm install
npm run dev        # desarrollo en http://localhost:5173
npm test           # tests de los motores (Vitest)
npm run build      # build de producción en dist/
npm run preview    # sirve dist/ en http://localhost:4173
```

## Publicar en otro hosting

Sube la carpeta `dist/` a cualquier hosting estático con HTTPS (Netlify, GitHub Pages, Cloudflare Pages…). Las rutas usan `#`, así que no hace falta configurar redirecciones.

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
| 7. Comunidad | Hecho sin servidor: compartir entrenamientos, récords y rango como imagen; amigos por enlace de atleta; clasificación; retos individuales y en grupo. |

## Identidad visual

Basada en la imagen de referencia: fondo negro/grafito, botones principales claros en forma de píldora, verde lima para estados activos y confirmación, dorado para nivel y rangos, titulares en Barlow Semi Condensed.

- **Fotografías**: fotos de [Pexels](https://www.pexels.com/license/) (uso libre) para cada deporte y la bienvenida, optimizadas en WebP y empaquetadas en `public/media` para que funcionen sin conexión. Si una no carga, se muestra la ilustración vectorial equivalente.
- **Anatomía**: mapa ilustrado con las porciones reales de cada músculo, estrías según la dirección de las fibras y sombreado; versión femenina y masculina con proporciones propias.
- **Rangos**: siete (Principiante, Intermedio, Avanzado, Experto, Élite, Top y Leyenda), con emblemas metálicos.
- El perfil admite foto propia, guardada solo en el dispositivo.

## Pendiente y limitaciones conocidas

- **Catálogo**: unos 235 ejercicios definidos a mano frente al objetivo de 1.000. Las sesiones y programas se generan combinando el catálogo con reglas, no son 500 sesiones escritas una a una. Crecerá por lotes revisados.
- **Imágenes de ejercicios**: se usa el mapa anatómico con los músculos implicados; no hay fotos ni ilustraciones por ejercicio.
- **Comunidad**: funciona sin servidor mediante enlaces (amigos, clasificación, retos en grupo, compartir). No hay actualización en tiempo real: los datos de un amigo se refrescan cuando envía un enlace nuevo.

## Sistema de medición muscular y análisis por foto

- **Nivel por músculo** (`src/engine/levels.ts`, tablas en `src/engine/standards.ts`): se calcula con mediciones, no contando sesiones.
  - Fuerza: 1RM estimado de cada ejercicio relativo al peso corporal y comparado con estándares por sexo (más de 90 ejercicios mapeados; los de peso corporal por repeticiones o segundos, con lastre convertido).
  - Resistencia: 5 km equivalentes en running (fórmula de Riegel), 400 m de crol equivalentes en natación (ajuste por estilo), velocidad media en ciclismo (ajuste por desnivel y montaña) y minutos de fútbol (tope en Avanzado).
  - Niveles: Novato, Principiante, Intermedio, Avanzado, Experto y Élite, con grados I–III; insignia distinta por nivel (`src/components/TierBadge.tsx`).
- **Análisis por foto** (`src/features/body/poseAnalyzer.ts`, `src/engine/physique.ts`, memoria en `src/data/bodyTypes.ts`): todo en el dispositivo con MediaPipe Pose Landmarker (Google, licencia Apache 2.0; modelo y WASM en `public/mediapipe/`, se cachean al primer uso). Mide anchuras de la silueta frente a la altura, clasifica el tipo de cuerpo con tablas predefinidas y estima el nivel por zonas. Es una estimación por proporciones, no una prueba médica.
