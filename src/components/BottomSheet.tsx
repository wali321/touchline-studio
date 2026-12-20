import type { ReactNode } from 'react';
import { X } from 'lucide-react';

interface BottomSheetProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

export function BottomSheet({ title, onClose, children }: BottomSheetProps) {
  return (
    <section
      aria-label={title}
      className="animate-sheet-in fixed inset-x-0 bottom-0 z-40 max-h-[68dvh] rounded-t-[24px] bg-[var(--color-surface)] border-t border-[var(--color-border)] flex flex-col lg:static lg:max-h-none lg:rounded-none lg:border-t-0 lg:border-b lg:animate-none"
      style={{ boxShadow: 'var(--shadow-sheet)', paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--color-border)] shrink-0">
        <h2 className="font-display font-bold uppercase text-[1.25rem] tracking-[0.01em] text-[var(--color-primary)]">
          {title}
        </h2>
        <button
          id="close-drawer-btn"
          type="button"
          onClick={onClose}
          aria-label="Close drawer"
          className="w-[44px] h-[44px] rounded-[12px] bg-[var(--color-surface-elevated)] border border-[var(--color-border)] text-[var(--color-primary)] flex items-center justify-center cursor-pointer"
        >
          <X className="w-[18px] h-[18px]" strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>
      <div className="p-4 overflow-y-auto flex-1">{children}</div>
    </section>
  );
}
