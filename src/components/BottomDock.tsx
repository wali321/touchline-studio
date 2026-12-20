import { MousePointer2, PenLine, Pentagon, BookOpen, Share2 } from 'lucide-react';
import { usePlayStore } from '../store/usePlayStore';
import type { ToolId } from '../types/play';
import { PhaseScrubber } from './PhaseScrubber';

interface ToolSlot {
  id: ToolId | 'plays' | 'share';
  label: string;
  icon: typeof MousePointer2;
}

const PRIMARY_SLOTS: ToolSlot[] = [
  { id: 'move', label: 'Move', icon: MousePointer2 },
  { id: 'draw', label: 'Draw', icon: PenLine },
  { id: 'zone', label: 'Zone', icon: Pentagon },
  { id: 'plays', label: 'Plays', icon: BookOpen },
  { id: 'share', label: 'Share', icon: Share2 },
];

export function BottomDock() {
  const activeTool = usePlayStore((s) => s.activeTool);
  const activeDrawer = usePlayStore((s) => s.activeDrawer);
  const setActiveTool = usePlayStore((s) => s.setActiveTool);
  const setActiveDrawer = usePlayStore((s) => s.setActiveDrawer);

  const handleSlotClick = (id: ToolSlot['id']) => {
    if (id === 'plays') {
      setActiveDrawer(activeDrawer === 'plays' ? null : 'plays');
      return;
    }
    if (id === 'share') {
      setActiveDrawer(activeDrawer === 'share' ? null : 'share');
      return;
    }
    setActiveTool(id);
    if (activeDrawer === 'plays' || activeDrawer === 'share') {
      setActiveDrawer(null);
    }
  };

  return (
    <nav
      aria-label="Tactical workspace controls"
      className="shrink-0 w-full bg-[var(--color-surface)] border-t border-[var(--color-border)] lg:border-t-0"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <PhaseScrubber />

      {/* Lower row: 5 Primary Thumb-Zone Tool Slots (72px, >=48px targets, >=8px gap) */}
      <div className="h-[72px] px-2 lg:px-3 flex items-center justify-between gap-2">
        {PRIMARY_SLOTS.map((slot) => {
          const Icon = slot.icon;
          const isActive =
            slot.id === 'plays'
              ? activeDrawer === 'plays'
              : slot.id === 'share'
                ? activeDrawer === 'share'
                : activeDrawer !== 'plays' && activeDrawer !== 'share' && activeTool === slot.id;

          return (
            <button
              key={slot.id}
              id={`dock-slot-${slot.id}`}
              type="button"
              onClick={() => handleSlotClick(slot.id)}
              aria-pressed={isActive}
              aria-label={slot.label}
              className={`flex-1 min-w-[48px] h-[52px] rounded-[12px] border flex flex-col items-center justify-center gap-0.5 transition-colors duration-[160ms] cursor-pointer ${
                isActive
                  ? 'bg-[var(--color-tertiary)] text-[var(--color-on-tertiary)] border-[var(--color-tertiary)]'
                  : 'bg-[var(--color-surface-elevated)] text-[var(--color-primary)] border-[var(--color-border)] hover:border-[var(--color-secondary)]'
              }`}
            >
              <Icon className="w-[18px] h-[18px]" strokeWidth={1.75} aria-hidden="true" />
              <span className="text-[11px] font-semibold leading-none tracking-[0.02em]">
                {slot.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
