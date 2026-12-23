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

const ZONE_SIZES: { label: string; radius: number }[] = [
  { label: 'Small', radius: 2.0 },
  { label: 'Medium', radius: 3.3 },
  { label: 'Large', radius: 4.8 },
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
  const updateZone = usePlayStore((s) => s.updateZone);
  const deleteZone = usePlayStore((s) => s.deleteZone);

  const safePhaseIndex = Math.max(0, Math.min(activePhaseIndex, phases.length - 1));
  const phase = phases[safePhaseIndex] ?? phases[0];

  if (!selectedEntityId || !selectedKind) {
    return (
      <p className="text-[0.875rem] text-[var(--color-secondary)]">
        Tap a player token, arrow, or target zone on the pitch to rename it, add instructions, or edit its style.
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

        <label className="flex flex-col gap-1 text-[11px] font-semibold text-[var(--color-secondary)]">
          Player Name
          <input
            id="entity-name-input"
            type="text"
            maxLength={14}
            placeholder="e.g. Saka, Haaland, Curry"
            value={entity.name ?? ''}
            onChange={(e) => updateEntity(entity.id, { name: e.target.value })}
            className="h-[44px] px-3 rounded-[12px] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-primary)] text-[14px] font-semibold focus:outline-none focus:ring-1 focus:ring-[var(--color-tertiary)]"
          />
        </label>

        <div className="grid grid-cols-2 gap-2">
          <label className="flex flex-col gap-1 text-[11px] font-semibold text-[var(--color-secondary)]">
            Jersey #
            <input
              id="entity-number-input"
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
              id="entity-role-input"
              type="text"
              maxLength={4}
              placeholder="ST / CB"
              value={entity.role ?? ''}
              onChange={(e) => updateEntity(entity.id, { role: e.target.value.toUpperCase() })}
              className="h-[44px] px-3 rounded-[12px] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-primary)] tabular-mono text-[14px] font-semibold focus:outline-none focus:ring-1 focus:ring-[var(--color-tertiary)]"
            />
          </label>
        </div>

        <label className="flex flex-col gap-1 text-[11px] font-semibold text-[var(--color-secondary)]">
          Player Instruction
          <textarea
            id="entity-instruction-input"
            rows={2}
            placeholder="e.g. Screen #06 then attack near post"
            value={entity.instruction ?? ''}
            onChange={(e) => updateEntity(entity.id, { instruction: e.target.value })}
            className="p-3 rounded-[12px] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-primary)] text-[0.875rem] leading-[1.4] focus:outline-none focus:ring-1 focus:ring-[var(--color-tertiary)] resize-none"
          />
        </label>

        <p className="text-[11px] text-[var(--color-secondary)]">
          Name, jersey #, role, and instruction sync across every phase.
        </p>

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

    const canCurve = vector.kind === 'pass' || vector.kind === 'run';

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

        {canCurve && (
          <button
            id="vector-curve-toggle"
            type="button"
            aria-pressed={Boolean(vector.curved)}
            onClick={() => updateVector(vector.id, { curved: !vector.curved })}
            className={`min-h-[44px] px-3 rounded-[12px] border flex items-center justify-between text-[0.8125rem] font-semibold cursor-pointer ${
              vector.curved
                ? 'bg-[var(--color-tertiary)] text-[var(--color-on-tertiary)] border-[var(--color-tertiary)]'
                : 'bg-[var(--color-surface-elevated)] text-[var(--color-primary)] border-[var(--color-border)]'
            }`}
          >
            <span>Line Shape</span>
            <span className="tabular-mono text-[11px]">{vector.curved ? 'CURVED' : 'STRAIGHT'}</span>
          </button>
        )}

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

  const zone = phase.zones.find((z) => z.id === selectedEntityId);
  if (!zone) return null;

  return (
    <div className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-[11px] font-semibold text-[var(--color-secondary)]">
        Zone Label
        <input
          id="zone-label-input"
          type="text"
          maxLength={6}
          placeholder="NP / FP / 3PT"
          value={zone.label ?? ''}
          onChange={(e) => updateZone(zone.id, { label: e.target.value.toUpperCase() })}
          className="h-[44px] px-3 rounded-[12px] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-primary)] tabular-mono text-[14px] font-semibold focus:outline-none focus:ring-1 focus:ring-[var(--color-tertiary)]"
        />
      </label>

      {zone.shape === 'circle' && (
        <div className="grid grid-cols-3 gap-2">
          {ZONE_SIZES.map((s) => {
            const active = Math.abs((zone.radius ?? 3.3) - s.radius) < 0.6;
            return (
              <button
                key={s.label}
                type="button"
                onClick={() => updateZone(zone.id, { radius: s.radius })}
                className={`min-h-[44px] rounded-[12px] border text-[12px] font-semibold cursor-pointer ${
                  active
                    ? 'bg-[var(--color-tertiary)] text-[var(--color-on-tertiary)] border-[var(--color-tertiary)]'
                    : 'bg-[var(--color-surface-elevated)] text-[var(--color-primary)] border-[var(--color-border)]'
                }`}
              >
                {s.label}
              </button>
            );
          })}
        </div>
      )}

      <p className="text-[11px] text-[var(--color-secondary)]">
        Drag the zone directly on the pitch in Move mode.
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
