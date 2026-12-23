import { Trash2 } from 'lucide-react';
import { usePlayStore, type ZoneSubTool } from '../store/usePlayStore';
import type { VectorKind } from '../types/play';

const VECTOR_OPTIONS: { id: VectorKind; label: string; color: string }[] = [
  { id: 'pass', label: 'Pass', color: '#5BC0DE' },
  { id: 'run', label: 'Run', color: '#F4F5F0' },
  { id: 'dribble', label: 'Dribble', color: '#F4F5F0' },
  { id: 'screen', label: 'Screen', color: '#E6AE35' },
  { id: 'rebound', label: 'Rebound', color: '#E6AE35' },
];

const ZONE_OPTIONS: { id: ZoneSubTool; label: string }[] = [
  { id: 'zone', label: 'Zone' },
  { id: 'add-home', label: '+ Home' },
  { id: 'add-away', label: '+ Away' },
];

export function ToolSubBar() {
  const activeTool = usePlayStore((s) => s.activeTool);
  const activeVectorKind = usePlayStore((s) => s.activeVectorKind);
  const activeZoneSubTool = usePlayStore((s) => s.activeZoneSubTool);
  const activeDrawer = usePlayStore((s) => s.activeDrawer);
  const phases = usePlayStore((s) => s.phases);
  const activePhaseIndex = usePlayStore((s) => s.activePhaseIndex);

  const setActiveVectorKind = usePlayStore((s) => s.setActiveVectorKind);
  const setActiveZoneSubTool = usePlayStore((s) => s.setActiveZoneSubTool);
  const clearPhaseVectors = usePlayStore((s) => s.clearPhaseVectors);

  if (activeDrawer === 'plays' || activeDrawer === 'share' || activeTool === 'move') {
    return null;
  }

  const safeIdx = Math.max(0, Math.min(activePhaseIndex, phases.length - 1));
  const hasVectors = (phases[safeIdx]?.vectors.length ?? 0) > 0;

  return (
    <div
      id="tool-sub-bar"
      aria-label={activeTool === 'draw' ? 'Vector drawing tools' : 'Zone and token tools'}
      className="shrink-0 w-full px-2 py-1.5 bg-[var(--color-surface)] border-t border-[var(--color-border)] flex flex-col gap-1.5"
    >
      {activeTool === 'draw' && (
        <>
          <div className="grid grid-cols-5 gap-1">
            {VECTOR_OPTIONS.map((opt) => {
              const active = activeVectorKind === opt.id;
              return (
                <button
                  key={opt.id}
                  id={`vector-tool-${opt.id}`}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setActiveVectorKind(opt.id)}
                  className={`min-h-[44px] h-[44px] px-1 rounded-[10px] border flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer transition-colors ${
                    active
                      ? 'bg-[var(--color-tertiary)] text-[var(--color-on-tertiary)] border-[var(--color-tertiary)]'
                      : 'bg-[var(--color-surface-elevated)] text-[var(--color-primary)] border-[var(--color-border)]'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-[9999px] border border-[#0E1114]"
                    style={{ backgroundColor: active ? '#0E1114' : opt.color }}
                    aria-hidden="true"
                  />
                  <span className="leading-none tracking-[0.01em]">{opt.label}</span>
                </button>
              );
            })}
          </div>
          {hasVectors && (
            <button
              id="clear-vectors-btn"
              type="button"
              onClick={clearPhaseVectors}
              className="self-end h-[36px] px-2.5 rounded-[10px] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-secondary)] hover:text-[var(--color-error)] hover:border-[var(--color-error)] text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
              Clear arrows
            </button>
          )}
        </>
      )}

      {activeTool === 'zone' && (
        <div className="grid grid-cols-3 gap-2">
          {ZONE_OPTIONS.map((opt) => {
            const active = activeZoneSubTool === opt.id;
            return (
              <button
                key={opt.id}
                id={`zone-tool-${opt.id}`}
                type="button"
                aria-pressed={active}
                onClick={() => setActiveZoneSubTool(opt.id)}
                className={`min-h-[44px] h-[44px] px-3 rounded-[12px] border text-[12px] font-semibold cursor-pointer transition-colors ${
                  active
                    ? 'bg-[var(--color-tertiary)] text-[var(--color-on-tertiary)] border-[var(--color-tertiary)]'
                    : 'bg-[var(--color-surface-elevated)] text-[var(--color-primary)] border-[var(--color-border)]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
