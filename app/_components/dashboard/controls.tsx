import type { ReactNode } from "react";

export const focusRingClass =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amp-white";

export const insetFocusRingClass =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-amp-white";

export const primaryButton = `inline-flex items-center justify-center border border-amp-current-bright bg-amp-current-bright px-3 py-2 font-body text-[10px] font-semibold uppercase tracking-[0.18em] text-amp-black transition-colors hover:border-amp-white hover:bg-amp-white disabled:cursor-not-allowed disabled:opacity-40 ${focusRingClass}`;

export const secondaryButton = `inline-flex items-center justify-center border border-amp-line bg-transparent px-3 py-2 font-body text-[10px] font-semibold uppercase tracking-[0.18em] text-amp-white transition-colors hover:border-amp-grey disabled:cursor-not-allowed disabled:opacity-40 ${focusRingClass}`;

export const textButton = `inline-flex items-center justify-center px-1 py-1 font-body text-[10px] font-semibold uppercase tracking-[0.18em] text-amp-grey transition-colors hover:text-amp-white disabled:cursor-not-allowed disabled:opacity-40 ${focusRingClass}`;

export const dangerButton = `inline-flex items-center justify-center px-1 py-1 font-body text-[10px] font-semibold uppercase tracking-[0.18em] text-amp-current-bright transition-colors hover:text-amp-white disabled:cursor-not-allowed disabled:opacity-40 ${focusRingClass}`;

export const inputClass = `block w-full border border-amp-line bg-amp-black px-3 py-2 font-body text-sm text-amp-white transition-colors placeholder:text-amp-grey focus:border-amp-current-bright disabled:opacity-50 ${focusRingClass}`;

export const labelClass =
  "block font-body text-[10px] font-semibold uppercase tracking-[0.2em] text-amp-grey";

export function SectionHeader({
  title,
  action,
  meta,
}: {
  title: string;
  action?: ReactNode;
  meta?: string;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amp-line px-4 py-3 sm:px-5">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 className="font-display text-3xl font-black uppercase leading-none tracking-tight text-amp-white">
          {title}
        </h2>
        {meta ? (
          <span className="font-body text-[10px] uppercase tracking-[0.18em] text-amp-grey">
            {meta}
          </span>
        ) : null}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <p className="px-4 py-6 font-body text-xs uppercase tracking-[0.14em] text-amp-grey sm:px-5">
      {children}
    </p>
  );
}
