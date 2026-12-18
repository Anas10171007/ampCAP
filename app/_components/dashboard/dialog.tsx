"use client";

import { useEffect, useId, type ReactNode } from "react";
import { textButton } from "./controls";

export function Dialog({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const titleId = useId();

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-amp-black/85 sm:items-center sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto border border-amp-line bg-amp-panel"
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-amp-line bg-amp-panel px-4 py-3 sm:px-5">
          <h2
            id={titleId}
            className="font-display text-3xl font-black uppercase leading-none tracking-tight text-amp-white"
          >
            {title}
          </h2>
          <button type="button" className={textButton} onClick={onClose}>
            Close
          </button>
        </div>

        <div className="p-4 sm:p-5">{children}</div>
      </div>
    </div>
  );
}
