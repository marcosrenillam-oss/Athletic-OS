import { ArrowDown, ArrowUp, Moon, RotateCcw, Sun, SunMoon } from 'lucide-react';
import type { HomeWidgetId, MuscleRankId } from '@/domain/types';
import { useStore } from '@/store/store';
import { DEFAULT_RANK_COLORS, MUSCLE_RANK_NAMES } from '@/data/catalog';
import { Field, Segmented, Stepper, Switch, TopBar } from '@/ui/ui';

export const WIDGET_NAMES: Record<HomeWidgetId, string> = {
  today: 'Plan del día',
  level: 'Nivel, rango y XP',
  stats: 'Entrenamientos y calorías',
  week: 'Actividad semanal',
  load: 'Recuperación y carga',
  streak: 'Racha',
  goals: 'Objetivos',
  records: 'Últimos récords',
  sports: 'Resumen por deporte',
  coach: 'Acceso al Smart Coach',
};

export const SettingsScreen = () => {
  const settings = useStore((s) => s.settings);
  const update = useStore((s) => s.updateSettings);
  const widgets = settings.homeWidgets;
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= widgets.length) return;
    const w = [...widgets];
    [w[i], w[j]] = [w[j], w[i]];
    update({ homeWidgets: w });
  };
  return (
    <div className="screen">
      <TopBar back title="Ajustes" />
      <div className="stack" style={{ ['--gap' as string]: '22px' }}>
        <Field label="Tema">
          <Segmented
            value={settings.theme}
            onChange={(theme) => update({ theme })}
            options={[
              { id: 'dark', label: <span className="row" style={{ ['--gap' as string]: '6px', justifyContent: 'center' }}><Moon size={15} /> Oscuro</span> },
              { id: 'light', label: <span className="row" style={{ ['--gap' as string]: '6px', justifyContent: 'center' }}><Sun size={15} /> Claro</span> },
              { id: 'system', label: <span className="row" style={{ ['--gap' as string]: '6px', justifyContent: 'center' }}><SunMoon size={15} /> Sistema</span> },
            ]}
          />
        </Field>

        <div>
          <div className="label">Pantalla de inicio</div>
          <p className="tiny muted mt-4">Ordena y elige qué ves primero.</p>
          <div className="list mt-8">
            {widgets.map((w, i) => (
              <div key={w.id} className="list-row" style={{ minHeight: 50 }}>
                <div className="grow bold small" style={{ opacity: w.visible ? 1 : 0.5 }}>
                  {WIDGET_NAMES[w.id]}
                </div>
                <button className="icon-btn sm plain" aria-label="Subir" onClick={() => move(i, -1)} disabled={i === 0}>
                  <ArrowUp size={16} />
                </button>
                <button className="icon-btn sm plain" aria-label="Bajar" onClick={() => move(i, 1)} disabled={i === widgets.length - 1}>
                  <ArrowDown size={16} />
                </button>
                <Switch label={`Mostrar ${WIDGET_NAMES[w.id]}`} on={w.visible} onChange={(v) => update({ homeWidgets: widgets.map((x) => (x.id === w.id ? { ...x, visible: v } : x)) })} />
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="row between">
            <div className="label">Colores del mapa muscular</div>
            <button className="btn ghost sm" onClick={() => update({ rankColors: DEFAULT_RANK_COLORS })}>
              <RotateCcw size={14} /> Restablecer
            </button>
          </div>
          <div className="list mt-8">
            {(Object.keys(MUSCLE_RANK_NAMES) as MuscleRankId[]).map((r) => (
              <label key={r} className="list-row" style={{ minHeight: 50 }}>
                <span className="dot" style={{ background: settings.rankColors[r], width: 14, height: 14 }} />
                <span className="grow small bold">{MUSCLE_RANK_NAMES[r]}</span>
                <input type="color" aria-label={`Color ${MUSCLE_RANK_NAMES[r]}`} value={settings.rankColors[r]} onChange={(e) => update({ rankColors: { ...settings.rankColors, [r]: e.target.value } })} style={{ width: 44, height: 32, border: 0, background: 'none', padding: 0 }} />
              </label>
            ))}
          </div>
        </div>

        <Field label="Unidad de peso" hint="Tus registros se guardan igual; solo cambia cómo se muestran e introducen.">
          <Segmented value={settings.weightUnit} onChange={(weightUnit) => update({ weightUnit })} options={[{ id: 'kg', label: 'Kilogramos (kg)' }, { id: 'lb', label: 'Libras (lb)' }]} />
        </Field>

        <Field label="Descanso por defecto entre series">
          <Stepper value={settings.defaultRestSec} onChange={(defaultRestSec) => update({ defaultRestSec })} step={15} min={15} max={600} unit="s" />
        </Field>

        <div className="card row">
          <div className="grow">
            <div className="bold">Vibración</div>
            <div className="small muted">Al terminar el descanso (si el dispositivo lo permite).</div>
          </div>
          <Switch label="Vibración" on={settings.haptics} onChange={(haptics) => update({ haptics })} />
        </div>
      </div>
    </div>
  );
};
