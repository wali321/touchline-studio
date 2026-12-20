import { Repeat, Trash2 } from 'lucide-react';
import { usePlayStore } from '../store/usePlayStore';

const DURATION_PRESETS = [0.9, 1.5, 2.0, 3.0];

export function PhaseEditor() {
  const phases = usePlayStore((s) => s.phases);
  const activePhaseIndex = usePlayStore((s) => s.activePhaseIndex);
  const playback = usePlayStore((s) => s.playback);

  const updatePhaseDuration = usePlayStore((s) => s.updatePhaseDuration);
  const updatePhaseNote = usePlayStore((s) => s.updatePhaseNote);
  const deletePhase = usePlayStore((s) => s.deletePhase);
  const setPlayback = usePlayStore((s) => s.setPlayback);

  const phase = phases[activePhaseIndex] ?? phases[0];

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="tabular-mono text-[12px] font-semibold text-[var(--color-secondary)]">
          DURATION ({phase.label})
        </span>
        <span className="tabular-mono text-[13px] font-semibold text-[var(--color-tertiary)]">
          {phase.durationSec.toFixed(1)}S
        </span>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {DURATION_PRESETS.map((dur) => {
          const active = Math.abs(phase.durationSec - dur) < 0.05;
          return (
            <button
              key={dur}
              type="button"
              onClick={() => updatePhaseDuration(activePhaseIndex, dur)}
              className={`min-h-[44px] rounded-[12px] border tabular-mono text-[12px] font-semibold cursor-pointer ${
                active
                  ? 'bg-[var(--color-tertiary)] text-[var(--color-on-tertiary)] border-[var(--color-tertiary)]'
                  : 'bg-[var(--color-surface-elevated)] text-[var(--color-primary)] border-[var(--color-border)]'
              }`}
            >
              {dur.toFixed(1)}s
            </button>
          );
        })}
      </div>

      <button
        id="loop-toggle-btn"
        type="button"
        aria-pressed={playback.loop}
        onClick={() => setPlayback({ loop: !playback.loop })}
        className={`min-h-[44px] px-3 rounded-[12px] border flex items-center justify-between text-[0.8125rem] font-semibold cursor-pointer ${
          playback.loop
            ? 'bg-[var(--color-tertiary)] text-[var(--color-on-tertiary)] border-[var(--color-tertiary)]'
            : 'bg-[var(--color-surface-elevated)] text-[var(--color-primary)] border-[var(--color-border)]'
        }`}
      >
        <span className="flex items-center gap-2">
          <Repeat className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          Loop Playback
        </span>
        <span className="tabular-mono text-[11px]">{playback.loop ? 'ON' : 'OFF'}</span>
      </button>

      <label className="flex flex-col gap-1 text-[11px] font-semibold text-[var(--color-secondary)]">
        Coaching Cue ({phase.label})
        <textarea
          id="phase-note-input"
          rows={3}
          value={phase.note}
          onChange={(e) => updatePhaseNote(activePhaseIndex, e.target.value)}
          placeholder="Describe screen timing, delivery trigger, or recovery role..."
          className="p-3 rounded-[12px] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-primary)] text-[0.875rem] leading-[1.4] focus:outline-none focus:ring-1 focus:ring-[var(--color-tertiary)] resize-none"
        />
      </label>

      {phases.length > 1 && (
        <button
          id="delete-phase-btn"
          type="button"
          onClick={() => deletePhase(activePhaseIndex)}
          className="min-h-[48px] px-4 rounded-[12px] border border-[var(--color-error)] text-[var(--color-error)] flex items-center justify-center gap-2 text-[0.875rem] font-semibold cursor-pointer hover:bg-[rgba(232,93,74,0.12)]"
        >
          <Trash2 className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          Delete {phase.label}
        </button>
      )}
    </div>
  );
}
