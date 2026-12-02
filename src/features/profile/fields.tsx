import type { EquipmentId, ExperienceLevel, GoalId, MuscleId, SportId, TrainingPlace, UserProfile } from '@/domain/types';
import { EQUIPMENT, GOALS, LEVELS, MUSCLES, PLACES, SPORTS, WEEKDAYS } from '@/data/catalog';
import { ChipSelect, Field, Segmented, Stepper } from '@/ui/ui';
import { useRef } from 'react';
import { fromUserWeight, toUserWeight, weightUnit } from '@/utils/format';
import { Avatar, ACCENTS, HAIR_COLORS, SKIN_TONES, fileToAvatar } from '@/components/Avatar';
import { Camera, Check, X } from 'lucide-react';

type P = UserProfile;
type Set = (patch: Partial<P>) => void;

export const AvatarEditor = ({ p, set }: { p: P; set: Set }) => {
  const a = p.avatar;
  const up = (patch: Partial<P['avatar']>) => set({ avatar: { ...a, ...patch } });
  const swatch = (colors: string[], cur: string | undefined, key: 'skin' | 'accent' | 'hairColor', label: string) => (
    <Field label={label}>
      <div className="row wrap">
        {colors.map((c) => (
          <button key={c} aria-label={`${label} ${c}`} onClick={() => up({ [key]: c })} style={{ width: 36, height: 36, borderRadius: 12, background: c, border: '2px solid', borderColor: cur === c ? 'var(--text)' : 'transparent', display: 'grid', placeItems: 'center', color: '#000' }}>
            {cur === c && <Check size={16} color={key === 'skin' || c === '#c6f432' || c === '#f5b82e' ? '#111' : '#fff'} />}
          </button>
        ))}
      </div>
    </Field>
  );
  const file = useRef<HTMLInputElement>(null);
  return (
    <div className="stack">
      <div className="row" style={{ justifyContent: 'center' }}>
        <Avatar config={a} size={112} />
      </div>
      <div className="row" style={{ justifyContent: 'center' }}>
        <button className="btn sm" onClick={() => file.current?.click()}>
          <Camera size={15} /> {a.photo ? 'Cambiar foto' : 'Usar una foto'}
        </button>
        {a.photo && (
          <button className="btn sm" onClick={() => up({ photo: undefined })}>
            <X size={15} /> Quitar foto
          </button>
        )}
        <input ref={file} type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) up({ photo: await fileToAvatar(f) }); e.target.value = ''; }} />
      </div>
      {a.photo && <p className="tiny muted center">La foto se guarda solo en este dispositivo. Sin foto se usa el avatar ilustrado.</p>}
      {p.sex === 'unspecified' && (
        <Field label="Silueta" hint="Como no has indicado tu sexo, elige la silueta para el avatar y los músculos.">
          <Segmented value={a.body} onChange={(body) => up({ body })} options={[{ id: 'female', label: 'Femenina' }, { id: 'male', label: 'Masculina' }]} />
        </Field>
      )}
      <Field label="Peinado">
        <ChipSelect
          value={a.hair}
          onChange={(h) => up({ hair: h as P['avatar']['hair'] })}
          options={[
            { id: 'long', label: 'Largo' },
            { id: 'bun', label: 'Moño' },
            { id: 'short', label: 'Corto' },
            { id: 'buzz', label: 'Rapado' },
            { id: 'curly', label: 'Rizado' },
          ]}
        />
      </Field>
      {swatch(SKIN_TONES, a.skin, 'skin', 'Tono de piel')}
      {swatch(HAIR_COLORS, a.hairColor, 'hairColor', 'Color de pelo')}
      {swatch(ACCENTS, a.accent, 'accent', 'Color de acento')}
    </div>
  );
};

/** El sexo se elige una sola vez y la app lo aplica en todo (silueta anatómica, avatar, estimaciones). */
export const SexField = ({ p, set }: { p: P; set: Set }) => (
  <Field label="Sexo" hint="La app lo usa automáticamente para la silueta de músculos y el avatar.">
    <Segmented
      value={p.sex}
      onChange={(sex) => set({ sex, avatar: sex === 'unspecified' ? p.avatar : { ...p.avatar, body: sex, hair: sex === 'male' && (p.avatar.hair === 'long' || p.avatar.hair === 'bun') ? 'short' : sex === 'female' && (p.avatar.hair === 'short' || p.avatar.hair === 'buzz') ? 'long' : p.avatar.hair } })}
      options={[
        { id: 'male', label: 'Hombre' },
        { id: 'female', label: 'Mujer' },
        { id: 'unspecified', label: 'Prefiero no decir' },
      ]}
    />
  </Field>
);

/** compact: sin nombre ni sexo (en el onboarding se piden en el primer paso). */
export const BasicFields = ({ p, set, compact }: { p: P; set: Set; compact?: boolean }) => (
  <div className="stack">
    {!compact && (
      <Field label="Nombre">
        <input className="input" value={p.name} onChange={(e) => set({ name: e.target.value })} placeholder="¿Cómo te llamas?" autoComplete="given-name" />
      </Field>
    )}
    {!compact && <SexField p={p} set={set} />}
    <div className="grid-2">
      <Field label="Año de nacimiento">
        <input className="input" inputMode="numeric" value={p.birthYear ?? ''} onChange={(e) => set({ birthYear: e.target.value ? Number(e.target.value.replace(/\D/g, '').slice(0, 4)) : undefined })} placeholder="1995" />
      </Field>
      <Field label="Altura (cm)">
        <input className="input" inputMode="numeric" value={p.heightCm ?? ''} onChange={(e) => set({ heightCm: e.target.value ? Number(e.target.value.replace(/\D/g, '').slice(0, 3)) : undefined })} placeholder="170" />
      </Field>
    </div>
    <Field label={`Peso (${weightUnit()})`} hint="Opcional. Permite estimar calorías y cargas relativas.">
      <Stepper value={p.weightKg === undefined ? undefined : toUserWeight(p.weightKg)} onChange={(v) => set({ weightKg: fromUserWeight(v) })} step={0.5} decimals={1} min={weightUnit() === 'lb' ? 66 : 30} max={weightUnit() === 'lb' ? 550 : 250} unit={weightUnit()} />
    </Field>
  </div>
);

export const LevelFields = ({ p, set }: { p: P; set: Set }) => (
  <div className="stack">
    <div className="stack" style={{ ['--gap' as string]: '8px' }}>
      {LEVELS.map((l) => (
        <button key={l.id} className="card tap" style={{ borderColor: p.level === l.id ? 'var(--blue)' : undefined }} onClick={() => set({ level: l.id as ExperienceLevel })} aria-pressed={p.level === l.id}>
          <div className="row between">
            <div>
              <div className="h3">{l.name}</div>
              <div className="small muted">{l.hint}</div>
            </div>
            {p.level === l.id && <Check size={20} color="var(--blue)" />}
          </div>
        </button>
      ))}
    </div>
    <Field label="Años de experiencia">
      <Stepper value={p.experienceYears} onChange={(experienceYears) => set({ experienceYears })} min={0} max={60} unit="años" />
    </Field>
  </div>
);

export const GoalSportFields = ({ p, set }: { p: P; set: Set }) => (
  <div className="stack">
    <Field label="Objetivos (el primero es el principal)">
      <ChipSelect multi value={p.goals} onChange={(g) => set({ goals: g as GoalId[] })} options={GOALS.map((g) => ({ id: g.id, label: g.name }))} />
    </Field>
    <Field label="Deportes que practicas">
      <ChipSelect multi value={p.sports} onChange={(s) => set({ sports: s as SportId[] })} options={SPORTS.map((s) => ({ id: s.id, label: s.name, color: s.color }))} />
    </Field>
  </div>
);

export const AvailabilityFields = ({ p, set }: { p: P; set: Set }) => (
  <div className="stack">
    <Field label="Días disponibles">
      <div className="row" style={{ ['--gap' as string]: '6px' }}>
        {WEEKDAYS.map((d, i) => {
          const on = p.availableDays.includes(i);
          return (
            <button key={i} className={`chip ${on ? 'on' : ''}`} style={{ flex: 1, justifyContent: 'center', padding: 0 }} aria-pressed={on} onClick={() => set({ availableDays: on ? p.availableDays.filter((x) => x !== i) : [...p.availableDays, i].sort() })}>
              {d}
            </button>
          );
        })}
      </div>
    </Field>
    <Field label="Duración habitual de la sesión">
      <ChipSelect value={String(p.sessionMinutes)} onChange={(v) => set({ sessionMinutes: Number(v) })} options={[15, 20, 30, 45, 60, 75, 90].map((m) => ({ id: String(m), label: `${m} min` }))} />
    </Field>
    <Field label="Lugar principal">
      <ChipSelect value={p.place} onChange={(v) => set({ place: v as TrainingPlace })} options={PLACES.map((x) => ({ id: x.id, label: x.name }))} />
    </Field>
    <Field label="Material disponible">
      <ChipSelect multi value={p.equipment} onChange={(v) => set({ equipment: (v as EquipmentId[]).includes('none') ? (v as EquipmentId[]) : ['none', ...(v as EquipmentId[])] })} options={EQUIPMENT.map((x) => ({ id: x.id, label: x.name }))} />
    </Field>
  </div>
);

export const LimitFields = ({ p, set }: { p: P; set: Set }) => (
  <div className="stack">
    <Field label="Zonas a evitar o cuidar" hint="El Smart Coach no propondrá ejercicios que carguen principalmente estas zonas. No es un diagnóstico médico.">
      <ChipSelect multi value={p.avoidMuscles} onChange={(v) => set({ avoidMuscles: v as MuscleId[] })} options={MUSCLES.map((m) => ({ id: m.id, label: m.name }))} />
    </Field>
    <Field label="Notas sobre limitaciones">
      <textarea className="textarea" value={p.limitationsNote} onChange={(e) => set({ limitationsNote: e.target.value })} placeholder="Ej.: molestias en la rodilla derecha al saltar" />
    </Field>
  </div>
);
