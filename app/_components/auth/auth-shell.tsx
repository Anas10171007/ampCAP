import Link from "next/link";
import type { ReactNode } from "react";
import { focusRingClass, textButton } from "../dashboard/controls";

export function AuthShell({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="relative z-10 flex min-h-full flex-1 flex-col">
      <header className="border-b border-amp-line bg-amp-black">
        <div className="mx-auto flex max-w-6xl items-end justify-between gap-4 px-4 py-4 sm:px-6 sm:py-5">
          <div>
            <p className="font-body text-[9px] font-semibold uppercase tracking-[0.28em] text-amp-grey">
              Residential electricity
            </p>
            <Link
              href="/"
              className={`mt-1 block w-fit font-display text-4xl font-black uppercase leading-none tracking-tight text-amp-white sm:text-5xl ${focusRingClass}`}
            >
              ampCAP
            </Link>
          </div>
          <Link href="/" className={textButton}>
            Dashboard
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 items-start justify-center px-4 py-10 sm:px-6 sm:py-16">
        <div className="w-full max-w-md border border-amp-line border-t-amp-current bg-amp-panel">
          <div className="border-b border-amp-line px-5 py-4 sm:px-6">
            <p className="font-body text-[9px] font-semibold uppercase tracking-[0.24em] text-amp-grey">
              {eyebrow}
            </p>
            <h1 className="mt-1 font-display text-4xl font-black uppercase leading-none tracking-tight text-amp-white">
              {title}
            </h1>
          </div>
          <div className="p-5 sm:p-6">{children}</div>
        </div>
      </main>
    </div>
  );
}
