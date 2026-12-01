# ATHLETIC OS — Arquitectura y plan de desarrollo

## 1. Análisis del entorno

- Repositorio vacío: se parte de cero.
- Node 22 + npm disponibles. Sin servicios de pago ni backend.
- Objetivo: PWA instalable en iPhone, offline, con almacenamiento local.

## 2. Stack

| Capa | Elección | Motivo |
|---|---|---|
| UI | React 19 + TypeScript | Componentes reutilizables y tipado estricto del modelo de datos |
| Build | Vite 7 | Arranque y compilación rápidos |
| PWA | vite-plugin-pwa (Workbox) | Service worker con precache completo → funciona sin conexión |
| Estado | Zustand | Store único, simple, sin boilerplate |
| Persistencia | IndexedDB (idb-keyval) | Más capacidad y robustez que localStorage en iOS |
| Navegación | React Router (HashRouter) | Funciona en cualquier hosting estático y offline |
| Iconos | lucide-react | Set consistente de trazo uniforme |
| Tipografía | Inter (texto) + Barlow Condensed (titulares/cifras), empaquetadas | Sin dependencia de Google Fonts → offline |
| Gráficas | SVG propio | Control total del estilo, cero peso extra |
| Tests | Vitest | Motores de cálculo (XP, récords, progresión, generador) probados |

## 3. Principio de datos: "registro bruto → todo lo demás derivado"

Solo se guardan **hechos** introducidos por el usuario (perfil, entrenamientos registrados,
sesiones planificadas, registros de recuperación, rutinas, ejercicios personalizados,
preferencias). Todo lo demás —XP, nivel, rango, récords, estadísticas, logros, niveles
musculares— se **calcula** con funciones puras en `src/engine/`.

Ventajas:
- Imposible que las estadísticas se desincronicen del historial.
- Si se edita o borra un entrenamiento, récords y XP se recalculan solos.
- El XP es verificable: depende de reglas de validez, no de un contador manipulable.
- Facilita la futura sincronización (solo se sincronizan los hechos).

## 4. Estructura del proyecto

```
src/
  domain/        Tipos del modelo de datos (User, WorkoutLog, Exercise, Plan…)
  data/          Catálogos estáticos: ejercicios, músculos, deportes, material, rangos, logros
  engine/        Lógica pura y testeada: validez, XP, récords, estadísticas,
                 progresión de cargas, carga/recuperación, generador del Smart Coach
  store/         Store Zustand + persistencia IndexedDB + migraciones + export/import
  ui/            Sistema de diseño: Card, Button, Chip, Sheet, Ring, Stat, Segmented…
  components/    Componentes de dominio: BodyMap, Avatar, gráficas, selector de ejercicios
  features/
    home/        Inicio (dashboard personalizable)
    coach/       Smart Coach, planificación, calendario, recuperación
    train/       Hub de entrenamiento, sesión de gimnasio, registro por deporte,
                 biblioteca, rutinas, historial, temporizadores
    progress/    Estadísticas, récords, anatomía, rangos, logros
    profile/     Perfil, edición, ajustes, datos y privacidad
    onboarding/  Alta inicial del perfil deportivo
  utils/         Fechas, formato, ids
```

## 5. Navegación (barra inferior, 5 pestañas)

| Pestaña | Finalidad | Subpantallas |
|---|---|---|
| **Inicio** | ¿Cómo voy y qué toca hoy? | Widgets personalizables (orden/visibilidad) |
| **Coach** | Decidir y planificar | Petición al coach → opciones → detalle → añadir al calendario; Calendario; Programas; Recuperación |
| **Entrenar** | Hacer y registrar | Empezar sesión, deportes, rutinas, biblioteca, historial, temporizador |
| **Progreso** | Ver la evolución | Resumen por periodos, gráficas, récords, mapa muscular, rangos y logros |
| **Perfil** | Quién soy y ajustes | Datos, avatar, material, preferencias, tema, colores de rango, exportar/importar, privacidad |

Regla: cada función tiene una ubicación clara a ≤2 toques desde su pestaña.

## 6. Modelo de datos (resumen)

- `UserProfile`: nombre, avatar (sexo/estilo/color), edad, altura, peso, nivel, experiencia,
  objetivos, deportes, días disponibles, duración de sesión, material, lugar, ejercicios
  descartados, zonas a evitar.
- `Settings`: tema, orden y visibilidad de widgets de Inicio, colores de rango, descanso por defecto, unidades.
- `Exercise`: id, nombre, descripción, técnica, músculos primarios/secundarios, dificultad,
  material, objetivos, deportes, patrón de movimiento (base de las sustituciones), tipo de
  métrica, prescripción recomendada, errores, variantes fácil/avanzada, alternativa en casa.
- `WorkoutLog`: sesión realizada con `sport` y bloque específico por deporte
  (`gym.exercises[].sets[]`, `run`, `swim`, `football`, `cycling`, `mobility`, `other`).
- `Routine`: plantilla de gimnasio reutilizable.
- `PlannedSession`: entrada de calendario (fecha, deporte, sesión generada o rutina, estado).
- `RecoveryLog`: sueño, fatiga, agujetas, estado de ánimo por día.
- `Goal`: objetivo medible (frecuencia semanal, marca, distancia…).

## 7. Sistema visual

- Tema oscuro por defecto (negro/grafito con superficies escalonadas) y tema claro equivalente.
- Tokens CSS en `:root`: `--bg`, `--surface-1..3`, `--text`, `--muted`, acentos
  `--blue` (eléctrico, color principal), `--cyan`, `--lime`, `--violet`, `--orange`, `--gold`.
- Verde lima solo como indicador, nunca dominante.
- Titulares y cifras en Barlow Condensed; texto en Inter.
- Tarjetas con radio 20px, sombras discretas, animaciones de 150–250 ms.
- Layout pensado para iPhone (safe areas, barra inferior táctil, objetivos ≥44px).

## 8. Fases

1. **Base**: identidad visual, navegación, Inicio, Perfil, persistencia, ajustes, export/import, onboarding.
2. **Entrenamiento**: biblioteca, gimnasio (series, reps, peso, RPE, calentamiento, superseries,
   descansos), casa, temporizadores, historial, rutinas, progresión de cargas.
3. **Multideporte**: fútbol, running, natación, calistenia, ciclismo, movilidad, otros — formularios propios.
4. **Smart Coach**: motor de reglas, catálogo de sesiones/programas, personalización, sustituciones.
5. **Rendimiento**: estadísticas, anatomía, rangos, XP, récords, logros.
6. **Planificación**: calendario día/semana/mes, planes semanales/mensuales, recuperación, control de carga.
7. **Comunidad y acabado**: retos, amigos, clasificaciones (requiere backend → capa `sync/` preparada), optimización, pruebas.

## 9. Riesgos técnicos

| Riesgo | Mitigación |
|---|---|
| iOS puede borrar almacenamiento de PWAs poco usadas | `navigator.storage.persist()` + exportación JSON manual |
| Catálogo grande (1.000 ejercicios) sin datos inventados | Crecer por lotes revisados; sustituciones derivadas del patrón de movimiento, no listas escritas a mano |
| XP manipulable | Reglas de validez + topes diarios + rangos con requisitos de constancia |
| Mapa muscular presentado como "escáner" | Nivel basado solo en volumen y cargas registradas; "sin datos" por defecto |
| Comunidad requiere servidor | Fase 7 detrás de una interfaz `SyncAdapter`; la app nunca depende de ella |
