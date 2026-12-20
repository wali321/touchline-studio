import { useEffect } from 'react';
import { TopHeader } from './components/TopHeader';
import { TacticalStage } from './canvas/TacticalStage';
import { BottomDock } from './components/BottomDock';
import { DrawerStub } from './components/DrawerStub';
import { ToolSubBar } from './components/ToolSubBar';
import { usePlayStore } from './store/usePlayStore';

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
                <div className="hidden lg:flex p-4 flex-col gap-3">
                  <h2 className="font-display font-bold uppercase text-[1.125rem] tracking-[0.02em] text-[var(--color-primary)]">
                    Studio Inspector
                  </h2>
                  <p className="text-[0.875rem] leading-[1.45] text-[var(--color-secondary)]">
                    Drag players or the ball in Move mode, sketch UEFA arrows with Draw, or place zones and tokens with Zone.
                  </p>
                </div>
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
