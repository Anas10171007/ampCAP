import { CircuitTrace } from "../dashboard/circuit-trace";
import { primaryButton } from "../dashboard/controls";

export const LANDING_TAGLINE = "Never get an electricity shock.";

export const LANDING_FEATURES = [
  "Forecast tracking",
  "Threshold alerts",
  "Meter reading log",
  "CSV export",
  "What-If scenario planning",
  "New Cycle tracking",
] as const;

const FEATURE_BASE_DELAY_MS = 1040;
const FEATURE_STAGGER_MS = 160;

export function LandingStage({
  liveCircuit,
  disabled,
  decorative = false,
  onGetStarted,
}: {
  liveCircuit: boolean;
  disabled: boolean;
  decorative?: boolean;
  onGetStarted?: () => void;
}) {
  return (
    <div className="landing-stage relative flex h-full w-full flex-col overflow-hidden bg-amp-black px-5 py-5 sm:px-8 sm:py-7">
      <CircuitTrace live={liveCircuit} />

      <div className="relative z-10 mx-auto flex h-full w-full max-w-6xl flex-col">
        <div className="flex items-center gap-3">
          <p className="shrink-0 font-body text-[9px] font-semibold uppercase tracking-[0.28em] text-amp-grey">
            Residential electricity
          </p>
          <span aria-hidden className="h-px flex-1 bg-amp-line" />
        </div>

        <div className="flex flex-1 flex-col items-start justify-center py-6">
          <h1 className="landing-wordmark relative inline-grid font-display text-[clamp(4.75rem,19vw,14rem)] font-black uppercase leading-[0.82] text-amp-white">
            <span
              aria-hidden
              className="landing-wordmark-outline col-start-1 row-start-1"
            >
              ampCAP
            </span>
            <span className="landing-wordmark-fill col-start-1 row-start-1">
              ampCAP
            </span>
          </h1>

          <div
            aria-hidden
            className="landing-accent mt-3 h-[2px] w-16 bg-amp-current-bright sm:mt-4 sm:w-24"
          />

          <p className="landing-tagline mt-4 max-w-xl font-body text-base leading-snug text-amp-white sm:mt-5 sm:text-lg">
            {LANDING_TAGLINE}
          </p>

          <ul className="mt-7 grid w-full max-w-4xl grid-cols-1 gap-x-8 gap-y-2.5 border-t border-amp-line pt-4 sm:mt-8 sm:grid-cols-2 sm:pt-5 lg:grid-cols-3">
            {LANDING_FEATURES.map((feature, index) => (
              <li
                key={feature}
                className="landing-feature flex items-baseline gap-2.5 font-body text-[10px] font-semibold uppercase leading-relaxed tracking-[0.16em] text-amp-white sm:text-[11px]"
                style={{
                  animationDelay: `${FEATURE_BASE_DELAY_MS + index * FEATURE_STAGGER_MS}ms`,
                }}
              >
                <span className="shrink-0 tabular-nums text-amp-grey">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span>{feature}</span>
              </li>
            ))}
          </ul>

          <div className="landing-cta mt-7 sm:mt-8">
            <button
              type="button"
              className={`${primaryButton} px-5 py-3 text-[11px] tracking-[0.2em]`}
              onClick={onGetStarted}
              disabled={disabled}
              tabIndex={decorative ? -1 : undefined}
            >
              Get Started
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
