import { useEffect, useState } from 'react';
import { Copy, Download, FilePlus2, Save, Trash2 } from 'lucide-react';
import { exportCurrentStagePng } from '../canvas/TacticalStage';
import {
  buildCoachingBriefText,
  deleteSavedPlay,
  listSavedPlays,
  savePlayToLocal,
  type SavedPlayRecord,
} from '../storage/playbookStorage';
import { getPresetMeta, type PlaysTab } from '../types/play';
import { usePlayStore } from '../store/usePlayStore';
import { BottomSheet } from './BottomSheet';
import { SurfaceDrawer } from './SurfaceDrawer';
import { EntityInspector } from './EntityInspector';
import { TemplatesDrawer } from './TemplatesDrawer';
import { PhaseEditor } from './PhaseEditor';

function MyPlaybookPanel() {
  const [savedPlays, setSavedPlays] = useState<SavedPlayRecord[]>(() => listSavedPlays());

  const title = usePlayStore((s) => s.title);
  const preset = usePlayStore((s) => s.preset);
  const customTurf = usePlayStore((s) => s.customTurf);
  const entities = usePlayStore((s) => s.entities);
  const phases = usePlayStore((s) => s.phases);
  const annotations = usePlayStore((s) => s.annotations);

  const loadTemplate = usePlayStore((s) => s.loadTemplate);
  const createBlankPlay = usePlayStore((s) => s.createBlankPlay);
  const setToast = usePlayStore((s) => s.setToast);

  useEffect(() => {
    setSavedPlays(listSavedPlays());
  }, []);

  const handleSave = () => {
    const saved = savePlayToLocal({
      title,
      preset,
      customTurf,
      entities,
      phases,
      annotations,
    });
    if (saved) {
      setSavedPlays(listSavedPlays());
      setToast('Saved to My Playbook');
    } else {
      setToast('Could not save locally', 'error');
    }
  };

  const handleDelete = (id: string) => {
    setSavedPlays(deleteSavedPlay(id));
    setToast('Removed from Playbook');
  };

  return (
    <div className="flex flex-col gap-2.5">
      <div className="grid grid-cols-2 gap-2">
        <button
          id="save-play-btn"
          type="button"
          onClick={handleSave}
          className="min-h-[44px] px-3 rounded-[12px] bg-[var(--color-tertiary)] text-[var(--color-on-tertiary)] text-[12px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Save className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          Save Current
        </button>
        <button
          id="new-blank-play-btn"
          type="button"
          onClick={() => {
            createBlankPlay();
            setToast('Started blank play');
          }}
          className="min-h-[44px] px-3 rounded-[12px] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-primary)] text-[12px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer hover:border-[var(--color-secondary)]"
        >
          <FilePlus2 className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          Blank Play
        </button>
      </div>

      {savedPlays.length === 0 ? (
        <div className="p-3 rounded-[12px] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[0.8125rem] text-[var(--color-secondary)]">
          No saved plays yet. Tap Save Current to store your routine locally on this device.
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {savedPlays.map((rec) => {
            const meta = getPresetMeta(rec.document.preset, rec.document.customTurf);
            return (
              <div
                key={rec.id}
                className="p-2.5 rounded-[12px] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] flex items-center justify-between gap-2"
              >
                <button
                  type="button"
                  onClick={() => {
                    loadTemplate(rec.document);
                    setToast(`Loaded ${rec.document.title}`);
                  }}
                  className="min-w-0 flex-1 text-left cursor-pointer"
                >
                  <div className="font-display font-bold uppercase text-[1rem] leading-tight text-[var(--color-primary)] truncate">
                    {rec.document.title}
                  </div>
                  <div className="tabular-mono text-[10px] font-semibold text-[var(--color-secondary)]">
                    {meta.shortLabel} · {rec.document.phases.length}P
                  </div>
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${rec.document.title}`}
                  onClick={() => handleDelete(rec.id)}
                  className="w-[40px] h-[40px] rounded-[10px] border border-[var(--color-border)] text-[var(--color-secondary)] hover:text-[var(--color-error)] hover:border-[var(--color-error)] flex items-center justify-center cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function SharePanel() {
  const title = usePlayStore((s) => s.title);
  const preset = usePlayStore((s) => s.preset);
  const customTurf = usePlayStore((s) => s.customTurf);
  const entities = usePlayStore((s) => s.entities);
  const phases = usePlayStore((s) => s.phases);
  const annotations = usePlayStore((s) => s.annotations);
  const setToast = usePlayStore((s) => s.setToast);

  const meta = getPresetMeta(preset, customTurf);

  const handleDownloadPng = () => {
    const dataUrl = exportCurrentStagePng();
    if (!dataUrl) {
      setToast('Canvas not ready to export', 'error');
      return;
    }
    const link = document.createElement('a');
    link.href = dataUrl;
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'play';
    link.download = `${slug}.png`;
    link.click();
    setToast('Downloaded PNG');
  };

  const handleCopyBrief = async () => {
    const text = buildCoachingBriefText(
      { title, preset, customTurf, entities, phases, annotations },
      `${meta.shortLabel} · ${meta.widthMeters}×${meta.lengthMeters}M`
    );
    try {
      await navigator.clipboard.writeText(text);
      setToast('Copied coaching brief');
    } catch {
      setToast('Clipboard unavailable', 'error');
    }
  };

  return (
    <div className="flex flex-col gap-2.5">
      <button
        id="export-png-btn"
        type="button"
        onClick={handleDownloadPng}
        className="min-h-[48px] px-4 rounded-[12px] bg-[var(--color-tertiary)] text-[var(--color-on-tertiary)] text-[0.875rem] font-semibold flex items-center justify-center gap-2 cursor-pointer"
      >
        <Download className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
        Download Pitch PNG
      </button>

      <button
        id="copy-brief-btn"
        type="button"
        onClick={handleCopyBrief}
        className="min-h-[48px] px-4 rounded-[12px] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-primary)] text-[0.875rem] font-semibold flex items-center justify-center gap-2 cursor-pointer hover:border-[var(--color-secondary)]"
      >
        <Copy className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
        Copy Coaching Brief
      </button>

      <p className="text-[12px] text-[var(--color-secondary)] leading-[1.4]">
        The coaching brief includes the play title, surface dimensions, player names with instructions, and every phase cue.
      </p>
    </div>
  );
}

export function DrawerStub() {
  const activeDrawer = usePlayStore((s) => s.activeDrawer);
  const animationEnabled = usePlayStore((s) => s.animationEnabled);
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
            ? animationEnabled
              ? 'PHASE INSTRUCTIONS'
              : 'PLAY INSTRUCTIONS'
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
          {playsTab === 'templates' ? <TemplatesDrawer /> : <MyPlaybookPanel />}
        </div>
      )}

      {activeDrawer === 'share' && <SharePanel />}
    </BottomSheet>
  );
}
