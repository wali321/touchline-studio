import { Undo2, Redo2, Play, Pause, Plus, Film } from 'lucide-react';
import { useStore } from 'zustand';
import { getPhaseStartTimeSec } from '../choreography/interpolation';
import { redoPlay, undoPlay, usePlayStore } from '../store/usePlayStore';

function formatClock(seconds: number): string {
  const clamped = Math.max(0, seconds);
  const mins = Math.floor(clamped / 60);
  const secs = Math.floor(clamped % 60);
  const tenths = Math.floor((clamped % 1) * 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

export function PhaseScrubber() {
  const phases = usePlayStore((s) => s.phases);
  const activePhaseIndex = usePlayStore((s) => s.activePhaseIndex);
  const animationEnabled = usePlayStore((s) => s.animationEnabled);
  const activeDrawer = usePlayStore((s) => s.activeDrawer);
  const playback = usePlayStore((s) => s.playback);

  const setActivePhaseIndex = usePlayStore((s) => s.setActivePhaseIndex);
  const setActiveDrawer = usePlayStore((s) => s.setActiveDrawer);
  const toggleAnimationEnabled = usePlayStore((s) => s.toggleAnimationEnabled);
  const addPhase = usePlayStore((s) => s.addPhase);
  const setPlayback = usePlayStore((s) => s.setPlayback);

  const canUndo = useStore(usePlayStore.temporal, (s) => s.pastStates.length > 0);
  const canRedo = useStore(usePlayStore.temporal, (s) => s.futureStates.length > 0);

  const handlePhaseClick = (idx: number) => {
    if (idx === activePhaseIndex) {
      setActiveDrawer(activeDrawer === 'phase' ? null : 'phase');
      return;
    }
    setActivePhaseIndex(idx);
    setPlayback({
      isPlaying: false,
      currentTimeSec: getPhaseStartTimeSec(phases, idx),
    });
  };

  return (
    <div className="min-h-[56px] px-2 lg:px-3 py-1.5 lg:py-2 flex flex-col gap-1.5 border-b border-[var(--color-border)]">
      {/* Row 1 (always visible): Undo / Redo on left, opt-in Animate toggle on right */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            id="undo-btn"
            type="button"
            disabled={!canUndo}
            onClick={() => undoPlay()}
            aria-label="Undo last change"
            className="w-[44px] h-[44px] rounded-[12px] bg-[var(--color-surface-elevated)] border border-[var(--color-border)] text-[var(--color-primary)] flex items-center justify-center disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-opacity"
          >
            <Undo2 className="w-[18px] h-[18px]" strokeWidth={1.75} aria-hidden="true" />
          </button>
          <button
            id="redo-btn"
            type="button"
            disabled={!canRedo}
            onClick={() => redoPlay()}
            aria-label="Redo change"
            className="w-[44px] h-[44px] rounded-[12px] bg-[var(--color-surface-elevated)] border border-[var(--color-border)] text-[var(--color-primary)] flex items-center justify-center disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-opacity"
          >
            <Redo2 className="w-[18px] h-[18px]" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <button
          id="animate-toggle-btn"
          type="button"
          aria-pressed={animationEnabled}
          onClick={toggleAnimationEnabled}
          className={`min-h-[44px] h-[44px] px-3 rounded-[12px] border flex items-center gap-1.5 text-[12px] font-semibold cursor-pointer transition-colors shrink-0 ${
            animationEnabled
              ? 'bg-[var(--color-tertiary)] text-[var(--color-on-tertiary)] border-[var(--color-tertiary)]'
              : 'bg-[var(--color-surface-elevated)] text-[var(--color-primary)] border-[var(--color-border)] hover:border-[var(--color-secondary)]'
          }`}
        >
          <Film className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span>Animate</span>
        </button>
      </div>

      {/* Row 2 (only visible when opt-in Animation Mode is ON) */}
      {animationEnabled && (
        <div className="flex items-center justify-between gap-2 pt-1 border-t border-[var(--color-border)]">
          <div className="flex items-center gap-1.5 min-w-0 flex-1 overflow-x-auto no-scrollbar py-0.5">
            {phases.map((phase, idx) => {
              const isActive = idx === activePhaseIndex;
              return (
                <button
                  key={phase.id}
                  id={`phase-pill-${idx + 1}`}
                  type="button"
                  onClick={() => handlePhaseClick(idx)}
                  aria-current={isActive ? 'step' : undefined}
                  aria-label={`Phase ${idx + 1}${isActive ? ' — tap again to edit timing and note' : ''}`}
                  title={isActive ? 'Tap again to edit phase timing & note' : `Jump to ${phase.label}`}
                  className={`min-w-[44px] h-[44px] px-2.5 rounded-[12px] tabular-mono text-[12px] font-semibold border transition-colors cursor-pointer shrink-0 ${
                    isActive
                      ? 'bg-[var(--color-tertiary)] text-[var(--color-on-tertiary)] border-[var(--color-tertiary)]'
                      : 'bg-[var(--color-surface-elevated)] text-[var(--color-secondary)] border-[var(--color-border)]'
                  }`}
                >
                  {phase.label}
                </button>
              );
            })}
            <button
              id="add-phase-btn"
              type="button"
              onClick={addPhase}
              aria-label="Add phase"
              className="w-[44px] h-[44px] rounded-[12px] border border-dashed border-[var(--color-border)] text-[var(--color-primary)] flex items-center justify-center cursor-pointer shrink-0 hover:border-[var(--color-tertiary)]"
            >
              <Plus className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden sm:inline lg:hidden tabular-mono text-[12px] font-semibold text-[var(--color-secondary)]">
              {formatClock(playback.currentTimeSec)}
            </span>
            <button
              id="play-toggle-btn"
              type="button"
              onClick={() => setPlayback({ isPlaying: !playback.isPlaying })}
              aria-label={playback.isPlaying ? 'Pause choreography' : 'Play choreography'}
              className="w-[44px] h-[44px] rounded-[9999px] bg-[var(--color-tertiary)] text-[var(--color-on-tertiary)] flex items-center justify-center cursor-pointer shrink-0"
            >
              {playback.isPlaying ? (
                <Pause className="w-[18px] h-[18px]" strokeWidth={2} aria-hidden="true" />
              ) : (
                <Play className="w-[18px] h-[18px] translate-x-[1px]" strokeWidth={2} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
