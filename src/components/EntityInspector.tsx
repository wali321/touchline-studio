import { Trash2 } from 'lucide-react';
import { usePlayStore } from '../store/usePlayStore';
import type { VectorKind } from '../types/play';

const VECTOR_KINDS: { id: VectorKind; label: string }[] = [
  { id: 'pass', label: 'Pass' },
  { id: 'run', label: 'Run' },
  { id: 'dribble', label: 'Dribble' },
  { id: 'screen', label: 'Screen' },
  { id: 'rebound', label: 'Rebound' },
];

export function EntityInspector() {
  const phases = usePlayStore((s) => s.phases);
  const activePhaseIndex = usePlayStore((s) => s.activePhaseIndex);
  const selectedEntityId = usePlayStore((s) => s.selectedEntityId);
  const selectedKind = usePlayStore((s) => s.selectedKind);

  const updateEntity = usePlayStore((s) => s.updateEntity);
  const deleteEntity = usePlayStore((s) => s.deleteEntity);
  const updateVector = usePlayStore((s) => s.updateVector);
  const deleteVector = usePlayStore((s) => s.deleteVector);
  const deleteZone = usePlayStore((s) => s.deleteZone);

  const phase = phases[activePhaseIndex] ?? phases[0];

  if (!selectedEntityId || !selectedKind) {
    return (
      <p className="text-[0.875rem] text-[var(--color-secondary)]">
        Tap a player token, arrow, or target zone on the pitch to inspect or edit it.
      </p>
    );
  }

  if (selectedKind === 'entity') {
    const entity = phase.entities.find((e) => e.id === selectedEntityId);
    if (!entity) return null;

    return (
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => updateEntity(entity.id, { team: 'home' })}
            className={`min-h-[44px] rounded-[12px] border text-[0.8125rem] font-semibold cursor-pointer ${
              entity.team === 'home'
                ? 'bg-[#F4F5F0] text-[#0E1114] border-[#F4F5F0]'
                : 'bg-[var(--color-surface-elevated)] text-[var(--color-secondary)] border-[var(--color-border)]'
            }`}
          >
            Home Circle
          </button>
          <button
            type="button"
            onClick={() => updateEntity(entity.id, { team: 'away' })}
            className={`min-h-[44px] rounded-[12px] border text-[0.8125rem] font-semibold cursor-pointer ${
              entity.team === 'away'
                ? 'bg-[#E85D4A] text-[#0E1114] border-[#E85D4A]'
                : 'bg-[var(--color-surface-elevated)] text-[var(--color-secondary)] border-[var(--color-border)]'
            }`}
          >
            Away Square
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="flex flex-col gap-1 text-[11px] font-semibold text-[var(--color-secondary)]">
            Jersey #
            <input
              type="text"
              maxLength={3}
              value={entity.number}
              onChange={(e) => updateEntity(entity.id, { number: e.target.value.toUpperCase() })}
              className="h-[44px] px-3 rounded-[12px] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-primary)] tabular-mono text-[14px] font-semibold focus:outline-none focus:ring-1 focus:ring-[var(--color-tertiary)]"
            />
          </label>
          <label className="flex flex-col gap-1 text-[11px] font-semibold text-[var(--color-secondary)]">
            Role Tag
            <input
              type="text"
              maxLength={4}
              placeholder="ST / CB"
              value={entity.role ?? ''}
              onChange={(e) => updateEntity(entity.id, { role: e.target.value.toUpperCase() })}
              className="h-[44px] px-3 rounded-[12px] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-primary)] tabular-mono text-[14px] font-semibold focus:outline-none focus:ring-1 focus:ring-[var(--color-tertiary)]"
            />
          </label>
        </div>

        <button
          id="delete-selected-btn"
          type="button"
          onClick={() => deleteEntity(entity.id)}
          className="min-h-[48px] px-4 rounded-[12px] border border-[var(--color-error)] text-[var(--color-error)] flex items-center justify-center gap-2 text-[0.875rem] font-semibold cursor-pointer hover:bg-[rgba(232,93,74,0.12)]"
        >
          <Trash2 className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          Remove Player
        </button>
      </div>
    );
  }

  if (selectedKind === 'vector') {
    const vector = phase.vectors.find((v) => v.id === selectedEntityId);
    if (!vector) return null;

    return (
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-3 gap-2">
          {VECTOR_KINDS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => updateVector(vector.id, { kind: item.id })}
              className={`min-h-[44px] rounded-[12px] border text-[12px] font-semibold cursor-pointer ${
                vector.kind === item.id
                  ? 'bg-[var(--color-tertiary)] text-[var(--color-on-tertiary)] border-[var(--color-tertiary)]'
                  : 'bg-[var(--color-surface-elevated)] text-[var(--color-primary)] border-[var(--color-border)]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <button
          id="delete-selected-btn"
          type="button"
          onClick={() => deleteVector(vector.id)}
          className="min-h-[48px] px-4 rounded-[12px] border border-[var(--color-error)] text-[var(--color-error)] flex items-center justify-center gap-2 text-[0.875rem] font-semibold cursor-pointer hover:bg-[rgba(232,93,74,0.12)]"
        >
          <Trash2 className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          Delete Vector
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-[0.875rem] text-[var(--color-secondary)]">
        Target delivery zone selected.
      </p>
      <button
        id="delete-selected-btn"
        type="button"
        onClick={() => deleteZone(selectedEntityId)}
        className="min-h-[48px] px-4 rounded-[12px] border border-[var(--color-error)] text-[var(--color-error)] flex items-center justify-center gap-2 text-[0.875rem] font-semibold cursor-pointer hover:bg-[rgba(232,93,74,0.12)]"
      >
        <Trash2 className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
        Delete Zone
      </button>
    </div>
  );
}
