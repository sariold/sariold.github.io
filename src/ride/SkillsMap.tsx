// Edit the station names here. The keys correspond to positions on the loop.
const skills = {
  west: "React",
  northWest: "Next.js",
  northEast: "C#",
  east: ".NET",
  southEast: "PostgreSQL",
  southWest: "Azure AI",
  center: "Python",
};

export const skillNames = Object.values(skills);

const loop = "#78a32a";
const rapid = "#da4034";
const local = "#f1ad05";

export default function SkillsMap() {
  return (
    <svg className="skills-map" viewBox="0 0 740 266" role="img"
      aria-label={"Skills map. " + skillNames.join(", ")}>
      <text x="16" y="30" className="map-title">SKILLS MAP</text>
      <g strokeWidth="11" fill="none" strokeLinecap="round">
        <path stroke={loop} d="M245 46H456Q471 46 483 58L523 98Q534 109 534 125V161Q534 175 522 187L503 206Q491 218 474 218H229Q213 218 202 207L174 179Q163 168 163 153V122Q163 107 174 96L211 59Q224 46 245 46Z" />
        <path stroke={local} d="M25 92H78Q91 92 100 101L161 162Q169 170 183 170H282Q295 170 305 160L352 113Q362 103 376 103H710" />
        <path stroke={rapid} d="M25 70H89Q102 70 112 80L162 130Q172 140 186 140H272Q283 140 293 130L334 89Q344 79 358 79H427Q441 79 450 88L513 151Q523 161 537 161H624Q636 161 646 171L681 206Q691 216 705 216H715" />
        <path stroke={local} d="M439 103H494" />
      </g>
      <g fill="#fff9e8" strokeWidth="4">
        <g stroke={loop}>
          {[260, 450].map(x => (
            <g key={x}><circle cx={x} cy="46" r="9" /><circle cx={x} cy="218" r="9" /></g>
          ))}
          {[300, 355, 410].map(x => (
            <g key={x}><circle cx={x} cy="46" r="5" /><circle cx={x} cy="218" r="5" /></g>
          ))}
        </g>
        {[216, 256].map(x => <circle key={x} cx={x} cy="170" r="5" stroke={local} />)}
        {[578, 618].map(x => <circle key={x} cx={x} cy="161" r="5" stroke={rapid} />)}
        <g stroke="#303340" strokeWidth="5">
          <rect x="151" y="121" width="24" height="54" rx="12" />
          <rect x="373" y="68" width="24" height="46" rx="12" />
          <circle cx="527" cy="103" r="11" />
          <circle cx="534" cy="161" r="12" />
        </g>
      </g>
      <g textAnchor="middle">
        <text x="260" y="26">{skills.northWest}</text>
        <text x="450" y="26">{skills.northEast}</text>
        <text x="260" y="256">{skills.southWest}</text>
        <text x="450" y="256">{skills.southEast}</text>
        <text x="385" y="149" className="hub">{skills.center}</text>
      </g>
      <text x="108" y="165" textAnchor="end" className="hub">{skills.west}</text>
      <text x="560" y="139" className="hub">{skills.east}</text>
    </svg>
  );
}
