import { type PlaysTab } from '../types/play';
import { usePlayStore } from '../store/usePlayStore';
import { BottomSheet } from './BottomSheet';
import { SurfaceDrawer } from './SurfaceDrawer';
import { EntityInspector } from './EntityInspector';
import { TemplatesDrawer } from './TemplatesDrawer';
import { PhaseEditor } from './PhaseEditor';

export function DrawerStub() {
  const activeDrawer = usePlayStore((s) => s.activeDrawer);
  const playsTab = usePlayStore((s) => s.playsTab);
  const setActiveDrawer = usePlayStore((s) => s.setActiveDrawer);
  const setPlaysTab = usePlayStore((s) => s.setPlaysTab);

  if (!activeDrawer) return null;

  const heading =
    activeDrawer === 'surface'
      ? 'PLAYING SURFACE'
      : activeDrawer === 'plays'
        ? 'PLAYS & VAULT'
        : activeDrawer === 'inspector'
          ? 'INSPECTOR'
          : activeDrawer === 'phase'
            ? 'PHASE TIMING'
            : 'SHARE & EXPORT';

  const tabs: { id: PlaysTab; label: string }[] = [
    { id: 'templates', label: 'Starter Templates' },
    { id: 'playbook', label: 'My Playbook' },
  ];

  return (
    <BottomSheet title={heading} onClose={() => setActiveDrawer(null)}>
      {activeDrawer === 'surface' && <SurfaceDrawer />}

      {activeDrawer === 'inspector' && <EntityInspector />}

      {activeDrawer === 'phase' && <PhaseEditor />}

      {activeDrawer === 'plays' && (
        <div className="flex flex-col gap-3">
          <div role="tablist" aria-label="Play library tabs" className="grid grid-cols-2 gap-2">
            {tabs.map((tab) => {
              const active = playsTab === tab.id;
              return (
                <button
                  key={tab.id}
                  id={`plays-tab-${tab.id}`}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setPlaysTab(tab.id)}
                  className={`min-h-[44px] rounded-[12px] border text-[0.8125rem] font-semibold cursor-pointer transition-colors ${
                    active
                      ? 'bg-[var(--color-tertiary)] text-[var(--color-on-tertiary)] border-[var(--color-tertiary)]'
                      : 'bg-[var(--color-surface-elevated)] text-[var(--color-secondary)] border-[var(--color-border)]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
          {playsTab === 'templates' ? (
            <TemplatesDrawer />
          ) : (
            <div className="p-3 rounded-[12px] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[0.875rem] text-[var(--color-secondary)]">
              Offline IndexedDB playbook vault with Recently Deleted recovery arrives in Milestone 5.
            </div>
          )}
        </div>
      )}

      {activeDrawer === 'share' && (
        <div className="flex flex-col gap-2 text-[0.875rem] text-[var(--color-secondary)]">
          <div className="p-3 rounded-[12px] border border-[var(--color-border)] bg-[var(--color-surface-elevated)]">
            Interactive <span className="tabular-mono text-[var(--color-primary)]">#play=</span> link, 3× DPR Matchday Poster PNG, WebCodecs MP4, and <span className="tabular-mono text-[var(--color-primary)]">gifenc</span> GIF export arrive in Milestone 5.
          </div>
        </div>
      )}
    </BottomSheet>
  );
}
