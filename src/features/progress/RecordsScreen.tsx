import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, ChevronUp, Share2, Trophy } from 'lucide-react';
import { shareCard } from '@/features/social/share';
import type { SportId } from '@/domain/types';
import { useDerived } from '@/store/derived';
import { sportById, SPORTS } from '@/data/catalog';
import { SportBadge } from '@/components/SportIcon';
import { LineChart } from '@/components/Charts';
import { Chip, Empty, toast, TopBar } from '@/ui/ui';
import { formatDate } from '@/utils/date';
import { fmtRecord } from './recordFormat';

export const RecordsScreen = () => {
  const { records } = useDerived();
  const nav = useNavigate();
  const [sport, setSport] = useState<SportId | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const list = useMemo(
    () =>
      Object.values(records.best)
        .filter((r) => !r.key.endsWith(':volume'))
        .filter((r) => !sport || r.sport === sport || (sport === 'gym' && r.exerciseId))
        .sort((a, b) => b.date.localeCompare(a.date)),
    [records, sport],
  );
  const sports = SPORTS.filter((s) => Object.values(records.best).some((r) => r.sport === s.id));
  if (!Object.keys(records.best).length)
    return (
      <div className="screen">
        <TopBar back title="Récords" />
        <Empty icon={<Trophy size={22} />} title="Sin marcas todavía" text="Cada vez que registres un entrenamiento se guardan tus mejores cargas, repeticiones, tiempos y distancias." />
      </div>
    );
  return (
    <div className="screen">
      <TopBar back title="Récords personales" />
      <div className="chips scroll" style={{ marginBottom: 14 }}>
        <Chip on={!sport} onClick={() => setSport(null)}>Todos</Chip>
        {sports.map((s) => <Chip key={s.id} on={sport === s.id} color={s.color} onClick={() => setSport(s.id)}>{s.name}</Chip>)}
      </div>
      <div className="stack" style={{ ['--gap' as string]: '8px' }}>
        {list.map((r) => {
          const history = records.events.filter((e) => e.key === r.key);
          const improvements = history.length - 1;
          const first = history[0];
          const isOpen = open === r.key;
          return (
            <div key={r.key} className="card tight">
              <button className="row" style={{ width: '100%', textAlign: 'left' }} onClick={() => setOpen(isOpen ? null : r.key)}>
                <SportBadge sport={r.sport} />
                <div className="grow">
                  <div className="small bold">{r.label}</div>
                  <div className="tiny muted">
                    {formatDate(r.date, { year: true })} · {improvements > 0 ? `${improvements} ${improvements === 1 ? 'mejora' : 'mejoras'} desde ${fmtRecord(first.value, r.unit)}` : 'Marca inicial'}
                  </div>
                </div>
                <div className="num" style={{ fontSize: 20 }}>{fmtRecord(r.value, r.unit)}</div>
                {isOpen ? <ChevronUp size={16} className="muted" /> : <ChevronDown size={16} className="muted" />}
              </button>
              {isOpen && (
                <div className="mt-8">
                  {history.length > 1 && <LineChart data={history.map((h) => ({ label: `${Number(h.date.slice(8))}/${Number(h.date.slice(5, 7))}`, value: h.value, detail: formatDate(h.date, { year: true }) }))} format={(v) => fmtRecord(v, r.unit)} />}
                  <div className="stack mt-8" style={{ ['--gap' as string]: '4px' }}>
                    {[...history].reverse().map((h) => (
                      <button key={h.date + h.logId} className="row between small" onClick={() => nav(`/train/history/${h.logId}`)}>
                        <span className="muted">{formatDate(h.date, { year: true })}{h.baseline ? ' · inicial' : ''}</span>
                        <span className="bold">{fmtRecord(h.value, h.unit)}</span>
                      </button>
                    ))}
                  </div>
                  <div className="row mt-8">
                    {r.exerciseId && <button className="btn ghost sm" style={{ paddingLeft: 0 }} onClick={() => nav(`/train/exercise/${r.exerciseId}`)}>Ver ejercicio</button>}
                    <button
                      className="btn ghost sm"
                      onClick={async () => {
                        const res = await shareCard(
                          { sport: r.sport, eyebrow: 'Récord personal', title: r.label, accent: '#f5c84b', stats: [['Marca', fmtRecord(r.value, r.unit)], ['Fecha', formatDate(r.date, { year: true })], ...(first && improvements > 0 ? ([['Primera marca', fmtRecord(first.value, r.unit)], ['Mejoras', String(improvements)]] as [string, string][]) : [])] },
                          `Nuevo récord: ${r.label} ${fmtRecord(r.value, r.unit)}`,
                        );
                        if (res === 'downloaded') toast('Imagen descargada');
                      }}
                    >
                      <Share2 size={14} /> Compartir
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <p className="tiny muted mt-16 center">{sportById('gym').name}: el 1RM estimado usa la fórmula de Epley con series de hasta 12 repeticiones.</p>
    </div>
  );
};
