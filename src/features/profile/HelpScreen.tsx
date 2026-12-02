import { Check } from 'lucide-react';
import { MountainArt } from '@/components/Art';
import { TopBar } from '@/ui/ui';

const FAQ: [string, string][] = [
  ['¿Cómo instalo la app en el iPhone?', 'Abre la app en Safari, pulsa Compartir y elige "Añadir a pantalla de inicio". Se abrirá a pantalla completa y funcionará sin conexión.'],
  ['¿Dónde se guardan mis datos?', 'Solo en este dispositivo. No hay cuentas ni servidores. Exporta una copia en Perfil → Datos y privacidad para no perder nada si cambias de móvil.'],
  ['¿Cómo funciona el Smart Coach?', 'Usa un motor de reglas y un catálogo locales: filtra ejercicios por tu nivel, material, objetivos y zonas a evitar, ajusta series al tiempo disponible y tiene en cuenta tu carga reciente. No usa IA generativa.'],
  ['¿Cómo se gana XP?', 'Solo con entrenamientos válidos (por ejemplo, al menos 3 series efectivas o 1 km corriendo). Cuentan los minutos, la intensidad, el trabajo real y los récords. Hay un tope diario.'],
  ['¿Qué significan los rangos?', 'Hay siete: Principiante, Intermedio, Avanzado, Experto, Élite, Top y Leyenda. Combinan nivel, semanas constantes (2+ sesiones) y récords personales. No se pueden conseguir registrando sesiones vacías.'],
  ['¿Cómo funcionan los amigos?', 'Sin cuentas ni servidores: en Perfil → Amigos compartes tu enlace de atleta (nivel, racha, actividad de la semana y retos; nunca tu historial ni tu foto). Al abrir el enlace de un amigo se añade a tu clasificación. Sus datos se actualizan cada vez que te envía un enlace nuevo.'],
  ['¿Cómo se calcula el nivel de cada músculo?', 'Con mediciones, no contando sesiones: tu fuerza relativa a tu peso (1RM estimado de cada ejercicio frente a estándares por sexo), tu ritmo en running (5 km equivalentes), natación (400 m equivalentes) y ciclismo (velocidad media), los minutos de fútbol y, si lo haces, el análisis por foto. Niveles: Novato, Principiante, Intermedio, Avanzado, Experto y Élite, con grados I, II y III.'],
  ['¿Cómo funciona el análisis por foto?', 'En Músculos › Analiza tu físico. Un modelo libre de detección corporal funciona dentro de tu móvil (sin internet ni IA de pago): localiza tu cuerpo, mide la anchura de hombros, cintura, cadera, brazos y piernas frente a tu altura y las compara con las tablas de referencia que la app trae guardadas para tu sexo y tipo de cuerpo. La foto no sale del móvil. Es una estimación por proporciones, no una prueba médica.'],
  ['¿Qué deportes cuentan para los músculos?', 'Todos. Para el nivel, cuenta el rendimiento de cada deporte. Para el volumen, el gimnasio suma series reales y el resto series equivalentes según minutos e intensidad.'],
  ['¿Se puede usar en horizontal?', 'No: la app está pensada solo en vertical. Si giras el móvil verás un aviso para volver a ponerlo en vertical.'],
  ['¿Por qué no elijo hombre o mujer en cada pantalla?', 'Lo indicas una vez al empezar (o en Perfil › Editar) y la app lo aplica en todo: silueta de músculos, avatar y estimaciones.'],
  ['¿Sirve como consejo médico?', 'No. Las recomendaciones son orientativas. Si tienes dolor o una lesión, consulta con un profesional sanitario.'],
];

export const HelpScreen = () => (
  <div className="screen">
    <TopBar back title="Ayuda y soporte" />
    <div className="art" style={{ minHeight: 0 }}>
      <MountainArt height={200} />
      <div style={{ position: 'absolute', left: 18, right: 18, bottom: 14 }}>
        <div className="display" style={{ fontSize: 24, color: '#fff' }}>Tu rendimiento. Sin límites.</div>
      </div>
    </div>
    <div className="card mt-16 stack" style={{ ['--gap' as string]: '8px' }}>
      {['Entrenador inteligente', 'Todos tus deportes', 'Sin suscripciones', 'Funciona sin conexión'].map((t) => (
        <div key={t} className="row small"><Check size={17} color="var(--accent)" strokeWidth={3} /> {t}</div>
      ))}
    </div>
    <div className="section stack" style={{ ['--gap' as string]: '8px' }}>
      {FAQ.map(([q, a]) => (
        <details key={q} className="card tight">
          <summary className="bold small" style={{ cursor: 'pointer' }}>{q}</summary>
          <p className="small text-2 mt-8">{a}</p>
        </details>
      ))}
    </div>
  </div>
);
