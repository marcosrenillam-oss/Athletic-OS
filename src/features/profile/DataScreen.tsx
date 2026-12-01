import { useEffect, useRef, useState } from 'react';
import { Download, FlaskConical, HardDrive, ShieldCheck, Trash2, Upload } from 'lucide-react';
import { useStore } from '@/store/store';
import { exportData, importData, requestPersistentStorage } from '@/store/backup';
import { clearDemo, loadDemo } from '@/store/demo';
import { confirmAction, cssVar, Switch, toast, TopBar } from '@/ui/ui';

export const DataScreen = () => {
  const s = useStore();
  const file = useRef<HTMLInputElement>(null);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [usage, setUsage] = useState<string>('');
  useEffect(() => {
    navigator.storage?.persisted?.().then(setPersisted).catch(() => setPersisted(null));
    navigator.storage?.estimate?.().then((e) => e.usage !== undefined && setUsage(`${(e.usage / 1024).toFixed(0)} KB usados`)).catch(() => undefined);
  }, []);

  const onImport = async (f?: File) => {
    if (!f) return;
    if (!(await confirmAction('¿Importar copia de seguridad?', { detail: 'Se sustituirán los datos actuales de este dispositivo por los del archivo.', ok: 'Importar' }))) return;
    try {
      const d = await importData(f);
      toast(`Importados ${d.logs.length} entrenamientos`);
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se pudo importar');
    }
  };

  return (
    <div className="screen">
      <TopBar back title="Datos y privacidad" />
      <div className="card accent" style={cssVar({ c: 'var(--green)' })}>
        <div className="row">
          <ShieldCheck size={20} color="var(--green)" />
          <div className="h3">Tus datos son tuyos</div>
        </div>
        <p className="small text-2 mt-8">
          Todo se guarda en este dispositivo (IndexedDB). No hay cuentas, servidores ni seguimiento. Haz copias de seguridad para no perder nada si cambias de móvil.
        </p>
        <div className="row mt-8 tiny muted">
          <HardDrive size={14} /> {persisted ? 'Almacenamiento persistente activado' : 'Almacenamiento estándar'} {usage && `· ${usage}`}
        </div>
        {!persisted && (
          <button className="btn sm mt-8" onClick={async () => setPersisted(await requestPersistentStorage())}>
            Pedir almacenamiento persistente
          </button>
        )}
      </div>

      <div className="section list">
        <button className="list-row" onClick={() => { exportData(); toast('Copia exportada'); }}>
          <div className="ico" style={cssVar({ c: 'var(--blue)' })}><Download size={18} /></div>
          <div className="grow"><div className="bold">Exportar copia (JSON)</div><div className="small muted">{s.logs.length} entrenamientos, {s.plans.length} planificados, {s.routines.length} rutinas</div></div>
        </button>
        <button className="list-row" onClick={() => file.current?.click()}>
          <div className="ico" style={cssVar({ c: 'var(--cyan)' })}><Upload size={18} /></div>
          <div className="grow"><div className="bold">Importar copia</div><div className="small muted">Restaura un archivo exportado</div></div>
        </button>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { void onImport(e.target.files?.[0]); e.target.value = ''; }} />
      </div>

      <div className="section card">
        <div className="row">
          <FlaskConical size={18} color="var(--gold)" />
          <div className="grow h3">Datos de demostración</div>
        </div>
        <p className="small muted mt-4">Entrenamientos de ejemplo identificados como demo. No se mezclan con los tuyos al borrarlos.</p>
        <div className="row mt-16">
          {s.demo ? (
            <button className="btn block" onClick={() => { clearDemo(); toast('Datos de demostración eliminados'); }}>Quitar datos demo</button>
          ) : (
            <button className="btn block" onClick={() => { loadDemo(); toast('Datos de demostración cargados'); }}>Cargar datos demo</button>
          )}
        </div>
      </div>

      <div className="section card row">
        <div className="grow">
          <div className="bold">Perfil público</div>
          <div className="small muted">Preparado para la futura función de comunidad. Mientras no exista sincronización, nada sale de tu dispositivo.</div>
        </div>
        <Switch label="Perfil público" on={s.settings.profilePublic} onChange={(profilePublic) => s.updateSettings({ profilePublic })} />
      </div>

      <div className="section">
        <button
          className="btn danger block"
          onClick={async () => {
            if (await confirmAction('¿Borrar todos los datos?', { detail: 'Se eliminarán perfil, entrenamientos, planes y ajustes de este dispositivo. No se puede deshacer.', danger: true, ok: 'Borrar todo' })) {
              s.resetAll();
              toast('Datos borrados');
            }
          }}
        >
          <Trash2 size={18} /> Borrar todos los datos
        </button>
      </div>
    </div>
  );
};
