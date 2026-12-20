import { Sun, Moon, Layers } from 'lucide-react';
import { getPresetMeta } from '../types/play';
import { usePlayStore } from '../store/usePlayStore';

export function TopHeader() {
  const title = usePlayStore((s) => s.title);
  const preset = usePlayStore((s) => s.preset);
  const customTurf = usePlayStore((s) => s.customTurf);
  const theme = usePlayStore((s) => s.theme);
  const activeDrawer = usePlayStore((s) => s.activeDrawer);
  const setTitle = usePlayStore((s) => s.setTitle);
  const toggleTheme = usePlayStore((s) => s.toggleTheme);
  const setActiveDrawer = usePlayStore((s) => s.setActiveDrawer);

  const meta = getPresetMeta(preset, customTurf);
  const dimsLabel = `${meta.widthMeters}×${meta.lengthMeters}M`;
  const surfaceOpen = activeDrawer === 'surface';

  return (
    <header
      className="shrink-0 w-full border-b bg-[var(--color-surface)] border-[var(--color-border)]"
      style={{ paddingTop: 'env(safe-area-inset-top)' }}
    >
      <div className="flex items-center justify-between gap-2 h-[52px] px-2 lg:px-4">
        <div className="min-w-0 flex-1 flex items-center gap-2">
          <span
            className="hidden sm:inline-flex items-center justify-center w-6 h-6 rounded-[6px] bg-[var(--color-tertiary)] text-[var(--color-on-tertiary)] font-display font-extrabold text-sm tracking-tight shrink-0"
            aria-hidden="true"
          >
            TS
          </span>
          <label htmlFor="play-title-input" className="sr-only">
            Play title
          </label>
          <input
            id="play-title-input"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value.toUpperCase())}
            placeholder="UNTITLED PLAY"
            className="w-full min-w-0 h-[44px] px-2 rounded-[6px] bg-transparent text-[var(--color-primary)] font-display font-extrabold uppercase text-[1.25rem] leading-[1.05] tracking-[-0.02em] focus:outline-none focus:bg-[var(--color-surface-elevated)] focus:ring-1 focus:ring-[var(--color-tertiary)] truncate"
          />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            id="surface-preset-btn"
            type="button"
            onClick={() => setActiveDrawer(surfaceOpen ? null : 'surface')}
            aria-expanded={surfaceOpen}
            aria-label={`Change playing surface, currently ${meta.label}`}
            className={`min-h-[44px] h-[44px] px-2.5 rounded-[12px] border flex items-center gap-1.5 transition-colors duration-[160ms] cursor-pointer ${
              surfaceOpen
                ? 'bg-[var(--color-tertiary)] text-[var(--color-on-tertiary)] border-[var(--color-tertiary)]'
                : 'bg-[var(--color-surface-elevated)] text-[var(--color-primary)] border-[var(--color-border)] hover:border-[var(--color-secondary)]'
            }`}
          >
            <Layers className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span className="tabular-mono text-[11px] font-semibold tracking-[0.04em] whitespace-nowrap">
              <span className="hidden sm:inline">{meta.shortLabel} · </span>
              {dimsLabel}
            </span>
          </button>

          <button
            id="theme-toggle-btn"
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to Daylight Chalk Mode' : 'Switch to Broadcast Dark Mode'}
            title={theme === 'dark' ? 'Daylight Chalk Mode' : 'Broadcast Dark Mode'}
            className="w-[44px] h-[44px] sm:w-[48px] sm:h-[48px] rounded-[12px] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-primary)] flex items-center justify-center transition-colors duration-[160ms] hover:border-[var(--color-secondary)] cursor-pointer shrink-0"
          >
            {theme === 'dark' ? (
              <Sun className="w-[18px] h-[18px]" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Moon className="w-[18px] h-[18px]" strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
