import cabin from "./assets/train/cabin.png";

// Cabin pixel coordinates. Each grip borrows a bare section of rail from
// alongside it, so the wall stays put when the grip swings away.
const grips = [
  { x: 154, bare: 250 },
  { x: 370, bare: 470 },
  { x: 628, bare: 530 },
  { x: 873, bare: 792 },
  { x: 1070, bare: 505 },
];

export default function StrapRail() {
  return (
    <svg className="strap-rail" viewBox="0 0 1174 151" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <image id="cabin-art" href={cabin} width="1672" height="941" />
        <clipPath id="rail-gap">
          <path d="M-20 15H20V75L41 116V140H-41V116L-20 75Z" />
        </clipPath>
        <clipPath id="grip">
          <path clipRule="evenodd" d="
            M-10 19 H9 Q14 19 14 26 V78 L34 115
            Q43 136 22 139 H-21 Q-43 138 -34 115 L-14 78 V26 Q-14 19 -10 19 Z
            M-6 92 Q-1 83 6 92 L20 119 Q23 126 15 126 H-15 Q-23 126 -20 119 Z" />
        </clipPath>
      </defs>
      <g className="rail-crop">
        <use href="#cabin-art" />
        {grips.map(({ x, bare }) => (
          <g key={x} transform={`translate(${x} 0)`}>
            <g clipPath="url(#rail-gap)">
              <use href="#cabin-art" x={-bare} />
            </g>
            <g className="strap" clipPath="url(#grip)">
              <use href="#cabin-art" x={-x} />
            </g>
          </g>
        ))}
      </g>
    </svg>
  );
}
