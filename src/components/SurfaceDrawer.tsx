import { useEffect, useState } from 'react';
import { PRESET_META_LIST } from '../types/play';
import { usePlayStore } from '../store/usePlayStore';

export function SurfaceDrawer() {
  const preset = usePlayStore((s) => s.preset);
  const customTurf = usePlayStore((s) => s.customTurf);
  const setPreset = usePlayStore((s) => s.setPreset);
  const setCustomTurf = usePlayStore((s) => s.setCustomTurf);
  const setActiveDrawer = usePlayStore((s) => s.setActiveDrawer);
  const setToast = usePlayStore((s) => s.setToast);

  const [turfW, setTurfW] = useState(String(customTurf.widthMeters));
  const [turfL, setTurfL] = useState(String(customTurf.lengthMeters));
  const [walls, setWalls] = useState(customTurf.reboundWalls);

  useEffect(() => {
    setTurfW(String(customTurf.widthMeters));
    setTurfL(String(customTurf.lengthMeters));
    setWalls(customTurf.reboundWalls);
  }, [customTurf.widthMeters, customTurf.lengthMeters, customTurf.reboundWalls]);

  const handleApplyCustomTurf = () => {
    const parsedW = Math.max(10, Math.min(90, Number(turfW) || 25));
    const parsedL = Math.max(16, Math.min(130, Number(turfL) || 42));
    setTurfW(String(parsedW));
    setTurfL(String(parsedL));
    setCustomTurf({ widthMeters: parsedW, lengthMeters: parsedL, reboundWalls: walls });
    setToast(`Rescaled to ${parsedW}×${parsedL}M turf`);
    setActiveDrawer(null);
  };

  return (
    <div className="flex flex-col gap-2">
      <p className="text-[12px] text-[var(--color-secondary)] pb-1">
        Players, ball, arrows, and zones auto-scale to fit the new surface.
      </p>
      {PRESET_META_LIST.map((item) => {
        const selected = item.key === preset;
        return (
          <button
            key={item.key}
            id={`preset-${item.key}`}
            type="button"
            onClick={() => {
              setPreset(item.key);
              setToast(`Switched to ${item.shortLabel}`);
              setActiveDrawer(null);
            }}
            className={`min-h-[48px] px-3 rounded-[12px] border flex items-center justify-between gap-2 text-left cursor-pointer transition-colors ${
              selected
                ? 'bg-[var(--color-tertiary)] text-[var(--color-on-tertiary)] border-[var(--color-tertiary)]'
                : 'bg-[var(--color-surface-elevated)] text-[var(--color-primary)] border-[var(--color-border)] hover:border-[var(--color-secondary)]'
            }`}
          >
            <span className="text-[0.875rem] font-semibold">{item.label}</span>
            <span className="tabular-mono text-[11px] font-semibold opacity-85">
              {item.widthMeters}×{item.lengthMeters}M
            </span>
          </button>
        );
      })}

      <div className="mt-2 pt-3 border-t border-[var(--color-border)] flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold uppercase text-[1rem] tracking-[0.02em] text-[var(--color-primary)]">
            Custom Turf Size
          </h3>
          {preset === 'custom-turf' && (
            <span className="tabular-mono text-[10px] font-semibold px-2 py-0.5 rounded-[6px] bg-[var(--color-tertiary)] text-[var(--color-on-tertiary)]">
              ACTIVE
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="flex flex-col gap-1 text-[11px] font-semibold text-[var(--color-secondary)]">
            Width (m)
            <input
              id="custom-turf-width"
              type="number"
              min={10}
              max={90}
              value={turfW}
              onChange={(e) => setTurfW(e.target.value)}
              className="h-[44px] px-3 rounded-[12px] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-primary)] tabular-mono text-[13px] font-semibold focus:outline-none focus:ring-1 focus:ring-[var(--color-tertiary)]"
            />
          </label>
          <label className="flex flex-col gap-1 text-[11px] font-semibold text-[var(--color-secondary)]">
            Length (m)
            <input
              id="custom-turf-length"
              type="number"
              min={16}
              max={130}
              value={turfL}
              onChange={(e) => setTurfL(e.target.value)}
              className="h-[44px] px-3 rounded-[12px] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-primary)] tabular-mono text-[13px] font-semibold focus:outline-none focus:ring-1 focus:ring-[var(--color-tertiary)]"
            />
          </label>
        </div>

        <button
          id="custom-turf-walls-toggle"
          type="button"
          aria-pressed={walls}
          onClick={() => setWalls((v) => !v)}
          className={`min-h-[44px] px-3 rounded-[12px] border flex items-center justify-between text-[0.8125rem] font-semibold cursor-pointer ${
            walls
              ? 'bg-[var(--color-surface-elevated)] text-[#E6AE35] border-[#E6AE35]'
              : 'bg-[var(--color-surface-elevated)] text-[var(--color-secondary)] border-[var(--color-border)]'
          }`}
        >
          <span>Rebound Walls</span>
          <span className="tabular-mono text-[11px]">{walls ? 'ON' : 'OFF'}</span>
        </button>

        <button
          id="apply-custom-turf-btn"
          type="button"
          onClick={handleApplyCustomTurf}
          className="min-h-[48px] px-4 rounded-[12px] bg-[var(--color-tertiary)] text-[var(--color-on-tertiary)] text-[0.875rem] font-semibold cursor-pointer"
        >
          Apply Custom Turf
        </button>
      </div>
    </div>
  );
}
