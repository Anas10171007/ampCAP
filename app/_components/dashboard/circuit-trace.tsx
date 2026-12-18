export function CircuitTrace({ live }: { live: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
      viewBox="0 0 720 360"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
    >
      <g stroke="var(--line)" strokeWidth="1">
        <path d="M468 360V286H536V222H618V154H696" />
        <path d="M468 286H396V206H318V122H246" />
        <path d="M536 222H586V296H720" />
        <path d="M396 206H454V274H512V338" />
        <path d="M618 154H662V84H720" />
        <path d="M318 122H270V54H196" />
        <path d="M512 274H556V330H604" />
        <path d="M246 122H174V180H96" />
      </g>

      <g fill="var(--panel)" stroke="var(--line)" strokeWidth="1">
        <rect x="463" y="281" width="10" height="10" />
        <rect x="391" y="201" width="10" height="10" />
        <rect x="531" y="217" width="10" height="10" />
        <rect x="313" y="117" width="10" height="10" />
        <rect x="613" y="149" width="10" height="10" />
        <rect x="241" y="117" width="10" height="10" />
        <rect x="507" y="269" width="10" height="10" />
        <rect x="91" y="175" width="10" height="10" />
      </g>

      {live ? (
        <g
          className="circuit-pulse"
          stroke="var(--current-bright)"
          strokeWidth="2"
          strokeLinecap="square"
        >
          <path d="M468 360V286H536V222H618V154H696" />
          <path d="M468 286H396V206H318V122H246" />
          <path d="M536 222H586V296H720" />
          <path d="M396 206H454V274H512V338" />
          <path d="M618 154H662V84H720" />
          <path d="M318 122H270V54H196" />
          <path d="M512 274H556V330H604" />
          <path d="M246 122H174V180H96" />
        </g>
      ) : null}
    </svg>
  );
}
