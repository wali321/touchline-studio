import { Undo2, Redo2, Play, Pause, Plus, Film, Layers2 } from 'lucide-react';
import { useStore } from 'zustand';
import { getPhaseStartTimeSec, getTotalDurationSec } from '../choreography/interpolation';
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
  const onionSkinEnabled = usePlayStore((s) => s.onionSkinEnabled);
  const activeDrawer = usePlayStore((s) => s.activeDrawer);
  const playback = usePlayStore((s) => s.playback);

  const setActivePhaseIndex = usePlayStore((s) => s.setActivePhaseIndex);
  const setActiveDrawer = usePlayStore((s) => s.setActiveDrawer);
  const toggleAnimationEnabled = usePlayStore((s) => s.toggleAnimationEnabled);
  const toggleOnionSkin = usePlayStore((s) => s.toggleOnionSkin);
  const setScrubbing = usePlayStore((s) => s.setScrubbing);
  const addPhase = usePlayStore((s) => s.addPhase);
  const setPlayback = usePlayStore((s) => s.setPlayback);

  const canUndo = useStore(usePlayStore.temporal, (s) => s.pastStates.length > 0);
  const canRedo = useStore(usePlayStore.temporal, (s) => s.futureStates.length > 0);

  const totalDuration = getTotalDurationSec(phases);
  const safeIdx = Math.max(0, Math.min(activePhaseIndex, phases.length - 1));
  const activeKfTime = getPhaseStartTimeSec(phases, safeIdx);
  const isBetweenKeyframes =
    animationEnabled &&
    phases.length > 1 &&
    Math.abs(playback.currentTimeSec - activeKfTime) > 0.02;

  const handleKeyframeClick = (idx: number) => {
    setScrubbing(false);
    const targetTime = getPhaseStartTimeSec(phases, idx);
    if (idx === safeIdx && !isBetweenKeyframes) {
      setActiveDrawer(activeDrawer === 'phase' ? null : 'phase');
      return;
    }
    setActivePhaseIndex(idx);
    setPlayback({
      isPlaying: false,
      currentTimeSec: targetTime,
    });
  };

  const handleScrubChange = (val: number) => {
    const clamped = Math.max(0, Math.min(totalDuration, val));
    let closest = 0;
    let bestDist = Infinity;
    for (let i = 0; i < phases.length; i += 1) {
      const dist = Math.abs(getPhaseStartTimeSec(phases, i) - clamped);
      if (dist < bestDist) {
        bestDist = dist;
        closest = i;
      }
    }
    setActivePhaseIndex(closest);
    if (bestDist <= 0.02) {
      setScrubbing(false);
      setPlayback({ isPlaying: false, currentTimeSec: getPhaseStartTimeSec(phases, closest) });
    } else {
      setScrubbing(true);
      setPlayback({ isPlaying: false, currentTimeSec: clamped });
    }
  };

  return (
    <div className="min-h-[56px] px-2 lg:px-3 py-1.5 lg:py-2 flex flex-col gap-1.5 border-b border-[var(--color-border)]">
      {/* Row 1: Undo / Redo on left, Onion + Animate toggles on right */}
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

        <div className="flex items-center gap-1.5 shrink-0">
          {animationEnabled && (
            <button
              id="onion-skin-toggle-btn"
              type="button"
              aria-pressed={onionSkinEnabled}
              onClick={toggleOnionSkin}
              title="Toggle onion-skin ghost frames"
              className={`min-h-[44px] h-[44px] px-2.5 rounded-[12px] border flex items-center gap-1 text-[12px] font-semibold cursor-pointer transition-colors ${
                onionSkinEnabled
                  ? 'bg-[var(--color-surface-elevated)] text-[var(--color-tertiary)] border-[var(--color-tertiary)]'
                  : 'bg-[var(--color-surface-elevated)] text-[var(--color-secondary)] border-[var(--color-border)]'
              }`}
            >
              <Layers2 className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>Onion</span>
            </button>
          )}
          <button
            id="animate-toggle-btn"
            type="button"
            aria-pressed={animationEnabled}
            onClick={toggleAnimationEnabled}
            className={`min-h-[44px] h-[44px] px-3 rounded-[12px] border flex items-center gap-1.5 text-[12px] font-semibold cursor-pointer transition-colors ${
              animationEnabled
                ? 'bg-[var(--color-tertiary)] text-[var(--color-on-tertiary)] border-[var(--color-tertiary)]'
                : 'bg-[var(--color-surface-elevated)] text-[var(--color-primary)] border-[var(--color-border)] hover:border-[var(--color-secondary)]'
            }`}
          >
            <Film className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>Animate</span>
          </button>
        </div>
      </div>

      {/* Row 2 (only visible when Animate is ON): Timestamp Keyframes + Scrubber */}
      {animationEnabled && (
        <div className="flex flex-col gap-1.5 pt-1.5 border-t border-[var(--color-border)]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0 flex-1 overflow-x-auto no-scrollbar py-0.5">
              {phases.map((phase, idx) => {
                const isActive = idx === safeIdx && !isBetweenKeyframes;
                const tsLabel = `${getPhaseStartTimeSec(phases, idx).toFixed(1)}s`;
                return (
                  <button
                    key={phase.id}
                    id={`phase-pill-${idx + 1}`}
                    type="button"
                    onClick={() => handleKeyframeClick(idx)}
                    aria-current={isActive ? 'step' : undefined}
                    aria-label={`Keyframe at ${tsLabel}${isActive ? ' — tap again to edit duration and instructions' : ''}`}
                    title={isActive ? 'Tap again to edit duration & instructions' : `Jump to ${tsLabel}`}
                    className={`min-w-[52px] h-[40px] px-2 rounded-[10px] tabular-mono text-[11px] font-semibold border transition-colors cursor-pointer shrink-0 ${
                      isActive
                        ? 'bg-[var(--color-tertiary)] text-[var(--color-on-tertiary)] border-[var(--color-tertiary)]'
                        : 'bg-[var(--color-surface-elevated)] text-[var(--color-secondary)] border-[var(--color-border)]'
                    }`}
                  >
                    {tsLabel}
                  </button>
                );
              })}
              <button
                id="add-phase-btn"
                type="button"
                onClick={addPhase}
                aria-label="Add next timestamp keyframe"
                title="Add next timestamp (clones board for onion-skinning)"
                className="w-[40px] h-[40px] rounded-[10px] border border-dashed border-[var(--color-border)] text-[var(--color-primary)] flex items-center justify-center cursor-pointer shrink-0 hover:border-[var(--color-tertiary)]"
              >
                <Plus className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>

            <button
              id="play-toggle-btn"
              type="button"
              disabled={phases.length < 2}
              onClick={() => {
                setScrubbing(false);
                setPlayback({ isPlaying: !playback.isPlaying });
              }}
              aria-label={playback.isPlaying ? 'Pause animation' : 'Play animation'}
              title={phases.length < 2 ? 'Add a timestamp keyframe (+) to play' : 'Play animation'}
              className="w-[40px] h-[40px] rounded-[9999px] bg-[var(--color-tertiary)] text-[var(--color-on-tertiary)] flex items-center justify-center cursor-pointer shrink-0 disabled:opacity-35 disabled:cursor-not-allowed"
            >
              {playback.isPlaying ? (
                <Pause className="w-[16px] h-[16px]" strokeWidth={2} aria-hidden="true" />
              ) : (
                <Play className="w-[16px] h-[16px] translate-x-[1px]" strokeWidth={2} aria-hidden="true" />
              )}
            </button>
          </div>

          {phases.length > 1 ? (
            <div className="flex items-center gap-2">
              <input
                id="timeline-scrubber"
                type="range"
                min={0}
                max={totalDuration}
                step={0.05}
                value={Math.max(0, Math.min(totalDuration, playback.currentTimeSec))}
                aria-label="Animation timestamp scrubber"
                onPointerDown={() => {
                  if (playback.isPlaying) setPlayback({ isPlaying: false });
                }}
                onChange={(e) => handleScrubChange(Number(e.target.value))}
                className="flex-1 h-2 accent-[#B8DF3E] cursor-pointer"
              />
              <span className="tabular-mono text-[10px] font-semibold text-[var(--color-secondary)] whitespace-nowrap shrink-0">
                {formatClock(playback.currentTimeSec)} / {formatClock(totalDuration)}
              </span>
            </div>
          ) : (
            <p className="text-[11px] text-[var(--color-secondary)] leading-tight">
              Tap <span className="tabular-mono text-[var(--color-primary)]">+</span> to add the next timestamp and move players using the onion skin.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
