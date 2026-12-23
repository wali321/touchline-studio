import { useEffect } from 'react';
import { FilePlus2 } from 'lucide-react';
import { TopHeader } from './components/TopHeader';
import { TacticalStage } from './canvas/TacticalStage';
import { BottomDock } from './components/BottomDock';
import { DrawerStub } from './components/DrawerStub';
import { EntityInspector } from './components/EntityInspector';
import { ToolSubBar } from './components/ToolSubBar';
import { usePlayStore } from './store/usePlayStore';

function DesktopStudioPanel() {
  const phases = usePlayStore((s) => s.phases);
  const activePhaseIndex = usePlayStore((s) => s.activePhaseIndex);
  const animationEnabled = usePlayStore((s) => s.animationEnabled);
  const selectedEntityId = usePlayStore((s) => s.selectedEntityId);
  const updatePhaseNote = usePlayStore((s) => s.updatePhaseNote);
  const createBlankPlay = usePlayStore((s) => s.createBlankPlay);
  const setToast = usePlayStore((s) => s.setToast);

  const safeIdx = Math.max(0, Math.min(activePhaseIndex, phases.length - 1));
  const phase = phases[safeIdx] ?? phases[0];

  return (
    <div className="hidden lg:flex p-4 flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display font-bold uppercase text-[1.125rem] tracking-[0.02em] text-[var(--color-primary)]">
          {selectedEntityId
            ? 'Edit Selection'
            : animationEnabled
              ? 'Phase Instructions'
              : 'Play Instructions'}
        </h2>
        <button
          type="button"
          onClick={() => {
            createBlankPlay();
            setToast('Started blank play');
          }}
          className="h-[34px] px-2.5 rounded-[10px] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-primary)] text-[11px] font-semibold flex items-center gap-1 cursor-pointer hover:border-[var(--color-secondary)]"
        >
          <FilePlus2 className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
          New
        </button>
      </div>

      {selectedEntityId ? (
        <EntityInspector />
      ) : (
        <label className="flex flex-col gap-1.5 text-[11px] font-semibold text-[var(--color-secondary)]">
          {animationEnabled ? `Instructions (${phase.label})` : 'Instructions'}
          <textarea
            id="desktop-phase-note-input"
            rows={4}
            value={phase.note}
            onChange={(e) => updatePhaseNote(safeIdx, e.target.value)}
            placeholder={
              animationEnabled
                ? 'Write instructions for this phase...'
                : 'Write instructions for this set piece...'
            }
            className="p-3 rounded-[12px] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-primary)] text-[0.875rem] leading-[1.4] focus:outline-none focus:ring-1 focus:ring-[var(--color-tertiary)] resize-none"
          />
        </label>
      )}
    </div>
  );
}

export function App() {
  const toast = usePlayStore((s) => s.toast);
  const activeDrawer = usePlayStore((s) => s.activeDrawer);
  const isFullscreen = usePlayStore((s) => s.isFullscreen);
  const setActiveDrawer = usePlayStore((s) => s.setActiveDrawer);
  const setToast = usePlayStore((s) => s.setToast);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 1800);
    return () => window.clearTimeout(t);
  }, [toast, setToast]);

  return (
    <div className="min-h-[100dvh] h-[100dvh] w-full overflow-hidden flex flex-col bg-[var(--color-neutral)] text-[var(--color-primary)]">
      {!isFullscreen && <TopHeader />}

      {/* Mobile: vertical stack (Stage flex-1 + BottomDock). Desktop >= 1024px: Stage + 320px right studio rail */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row">
        <TacticalStage />

        {!isFullscreen && (
          <aside
            aria-label="Studio controls"
            className="shrink-0 w-full lg:w-[320px] lg:border-l lg:border-[var(--color-border)] lg:bg-[var(--color-surface)] lg:flex lg:flex-col lg:justify-between"
          >
            {/* Single DrawerStub instance: bottom snap sheet on mobile, docked panel on desktop rail */}
            <div className="lg:flex lg:flex-col lg:flex-1 lg:min-h-0 lg:overflow-y-auto">
              {activeDrawer ? (
                <>
                  <button
                    type="button"
                    aria-label="Dismiss drawer"
                    onClick={() => setActiveDrawer(null)}
                    className="lg:hidden fixed inset-0 z-30 bg-[rgba(14,17,20,0.52)] border-0 cursor-default"
                  />
                  <DrawerStub />
                </>
              ) : (
                <DesktopStudioPanel />
              )}
            </div>

            <ToolSubBar />
            <BottomDock />
          </aside>
        )}
      </div>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed top-[92px] left-1/2 -translate-x-1/2 z-50 px-3 py-2 rounded-[12px] border text-[0.8125rem] font-semibold whitespace-nowrap ${
            toast.tone === 'error'
              ? 'bg-[var(--color-error)] text-[#0E1114] border-[var(--color-error)]'
              : 'bg-[var(--color-surface-elevated)] text-[var(--color-primary)] border-[var(--color-border)]'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}

export default App;
