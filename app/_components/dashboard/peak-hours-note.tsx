import { SectionHeader } from "./controls";

export function PeakHoursNote() {
  return (
    <section className="border border-amp-line bg-amp-panel">
      <SectionHeader title="Peak hours" meta="7-11 PM PKT" />
      <p className="px-4 py-4 font-body text-xs leading-relaxed text-amp-grey sm:px-5">
        Pakistan&apos;s typical high-demand hours are roughly 7-11 PM. Running
        major appliances outside 7-11 PM can ease load on the grid and may
        reduce costs under time-of-use tariffs.
      </p>
    </section>
  );
}
