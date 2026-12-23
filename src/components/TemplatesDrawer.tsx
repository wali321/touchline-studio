import { STARTER_TEMPLATES } from '../templates/starterTemplates';
import { usePlayStore } from '../store/usePlayStore';

export function TemplatesDrawer() {
  const loadTemplate = usePlayStore((s) => s.loadTemplate);
  const currentTitle = usePlayStore((s) => s.title);
  const animationEnabled = usePlayStore((s) => s.animationEnabled);
  const setToast = usePlayStore((s) => s.setToast);

  return (
    <div className="flex flex-col gap-2">
      {STARTER_TEMPLATES.map((tpl) => {
        const isCurrent = tpl.document.title === currentTitle;
        return (
          <button
            key={tpl.id}
            id={`template-${tpl.id}`}
            type="button"
            onClick={() => {
              loadTemplate(tpl.document);
              const suffix =
                !animationEnabled && tpl.document.phases.length > 1
                  ? ` · Enable Animate for ${tpl.document.phases.length} timestamps`
                  : '';
              setToast(`Loaded ${tpl.document.title}${suffix}`);
            }}
            className={`w-full p-3 rounded-[12px] border text-left flex flex-col gap-1.5 cursor-pointer transition-colors ${
              isCurrent
                ? 'bg-[var(--color-surface-elevated)] border-[var(--color-tertiary)]'
                : 'bg-[var(--color-surface-elevated)] border-[var(--color-border)] hover:border-[var(--color-secondary)]'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <span className="font-display font-bold uppercase text-[1.0625rem] leading-[1.05] tracking-[0.01em] text-[var(--color-primary)]">
                {tpl.title}
              </span>
              <span className="tabular-mono text-[10px] font-semibold px-1.5 py-0.5 rounded-[6px] bg-[var(--color-surface)] text-[var(--color-tertiary)] border border-[var(--color-border)] whitespace-nowrap shrink-0">
                {tpl.badge}
              </span>
            </div>
            <p className="text-[0.75rem] leading-[1.35] text-[var(--color-secondary)]">
              {tpl.summary}
            </p>
          </button>
        );
      })}
    </div>
  );
}
