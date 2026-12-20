import type { ActiveDragLoupe } from './EntityLayer';

interface ShiftLoupeProps {
  loupe: ActiveDragLoupe | null;
  stageWidth: number;
  stageHeight: number;
}

/**
 * Vogel & Baudisch Shift-inspired finger-occlusion callout.
 * Floats a crisp 56px precision crosshair 40px above the fingertip on touch drags,
 * automatically flipping downward near the top header and clamping horizontally.
 */
export function ShiftLoupe({ loupe, stageWidth, stageHeight }: ShiftLoupeProps) {
  if (!loupe) return null;

  const size = 56;
  const offset = 68; // 40px clearance above fingertip + half loupe size
  const flipDown = loupe.screenY < 108;
  const left = Math.max(36, Math.min(stageWidth - 36, loupe.screenX));
  const top = Math.max(36, Math.min(stageHeight - 36, flipDown ? loupe.screenY + offset : loupe.screenY - offset));

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute z-30 flex flex-col items-center gap-1"
      style={{
        left: `${left}px`,
        top: `${top}px`,
        transform: 'translate(-50%, -50%)',
      }}
    >
      <div
        className="relative flex items-center justify-center rounded-[9999px] bg-[rgba(22,27,32,0.92)] border-2 border-[#B8DF3E]"
        style={{
          width: `${size}px`,
          height: `${size}px`,
          boxShadow: 'var(--shadow-sheet)',
        }}
      >
        {/* Precision crosshair hairlines */}
        <span className="absolute inset-x-1.5 top-1/2 h-[1px] bg-[rgba(244,245,240,0.4)] -translate-y-1/2" />
        <span className="absolute inset-y-1.5 left-1/2 w-[1px] bg-[rgba(244,245,240,0.4)] -translate-x-1/2" />

        {loupe.shape === 'circle' && (
          <span
            className="relative z-10 w-6 h-6 rounded-[9999px] flex items-center justify-center text-[10px] font-semibold tabular-mono text-[#0E1114] border border-[#0E1114]"
            style={{ backgroundColor: loupe.color }}
          >
            {loupe.label}
          </span>
        )}
        {loupe.shape === 'square' && (
          <span
            className="relative z-10 w-6 h-6 rounded-[4px] flex items-center justify-center text-[10px] font-semibold tabular-mono text-[#0E1114] border border-[#0E1114]"
            style={{ backgroundColor: loupe.color }}
          >
            {loupe.label}
          </span>
        )}
        {loupe.shape === 'ball' && (
          <span
            className="relative z-10 w-3.5 h-3.5 rounded-[9999px] border border-[#0E1114]"
            style={{ backgroundColor: loupe.color }}
          />
        )}
        {loupe.shape === 'cursor' && (
          <span className="relative z-10 w-2 h-2 rounded-[9999px] bg-[#B8DF3E]" />
        )}
      </div>

      <span className="tabular-mono text-[10px] font-semibold px-1.5 py-0.5 rounded-[6px] bg-[rgba(14,17,20,0.92)] text-[#F4F5F0] border border-[#2B343E] whitespace-nowrap">
        {loupe.meterX.toFixed(1)}, {loupe.meterY.toFixed(1)}M
      </span>
    </div>
  );
}
