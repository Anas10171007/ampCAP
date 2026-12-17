const tokens = [
  { name: "black", value: "#0A0A09", varName: "--black" },
  { name: "black2", value: "#121210", varName: "--black2" },
  { name: "panel", value: "#181815", varName: "--panel" },
  { name: "line", value: "#2E2E2A", varName: "--line" },
  { name: "white", value: "#F3F2ED", varName: "--white" },
  { name: "grey", value: "#8C8B84", varName: "--grey" },
  { name: "grey-dim", value: "#59584F", varName: "--grey-dim" },
  { name: "current", value: "#C94A3C", varName: "--current" },
  { name: "current-bright", value: "#E86750", varName: "--current-bright" },
];

export default function Home() {
  return (
    <main className="relative z-10 flex flex-1 items-center justify-center px-6 py-16">
      <section className="w-full max-w-2xl border border-amp-line bg-amp-panel p-8 sm:p-12">
        <p className="text-[11px] font-medium uppercase tracking-[0.28em] text-amp-grey">
          Setup check
        </p>

        <h1 className="mt-5 font-display text-7xl font-black uppercase leading-[0.85] tracking-tight sm:text-8xl">
          amp<span className="text-amp-current">CAP</span>
        </h1>

        <p className="mt-7 max-w-md text-sm leading-6 text-amp-grey">
          Big Shoulders sets the wordmark above; this sentence is Archivo. The
          page sits on{" "}
          <code className="text-amp-white">--black</code> with{" "}
          <code className="text-amp-white">--white</code> text and{" "}
          <code className="text-amp-white">--current</code> for the accent.
        </p>

        <div className="mt-10 grid grid-cols-3 gap-px border border-amp-line bg-amp-line">
          {tokens.map((token) => (
            <div key={token.name} className="bg-amp-black2 p-3">
              <div
                className="h-10 w-full border border-amp-line"
                style={{ backgroundColor: `var(${token.varName})` }}
              />
              <p className="mt-2 text-[11px] font-medium uppercase tracking-[0.12em] text-amp-white">
                {token.name}
              </p>
              <p className="text-[11px] text-amp-grey-dim">{token.value}</p>
            </div>
          ))}
        </div>

        <p className="mt-8 text-[11px] uppercase tracking-[0.2em] text-amp-grey-dim">
          Grain overlay active
        </p>
      </section>
    </main>
  );
}
