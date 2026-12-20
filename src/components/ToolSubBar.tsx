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
  const setActiveVectorKind = usePlayStore((s) => s.setActiveVectorKind);
  const setActiveZoneSubTool = usePlayStore((s) => s.setActiveZoneSubTool);

  if (activeDrawer === 'plays' || activeDrawer === 'share' || activeTool === 'move') {
    return null;
  }

  return (
    <div
      id="tool-sub-bar"
      aria-label={activeTool === 'draw' ? 'Vector drawing tools' : 'Zone and token tools'}
      className="shrink-0 w-full px-2 py-1.5 bg-[var(--color-surface)] border-t border-[var(--color-border)]"
    >
      {activeTool === 'draw' && (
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
