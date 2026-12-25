// Match the village middle strip so the splashes stay anchored to the water.
const surface = 314;
const launch = 620;
const landing = 800;
// The second leap begins where the first lands, a little lower and quicker.
const first = { start: 1.65, duration: 1.2, height: 68 };
const second = { start: 3.55, duration: 1, height: 48 };

export function paintFish(svg: SVGSVGElement, seconds: number) {
  const followUp = seconds >= second.start - .1;
  const { start, duration, height } = followUp ? second : first;
  const t = (seconds - start) / duration;
  const active = t > -.12 && t < 1.9;
  svg.style.visibility = active ? "visible" : "hidden";
  if (!active) return;
  svg.querySelector(".jump")!.setAttribute("transform", `translate(${followUp ? landing - launch : 0} 0)`);

  // Follow the tangent of the arc, continuing below the surface at both ends.
  const x = launch + (landing - launch) * t;
  const y = surface - 4 * height * t * (1 - t);
  const angle = Math.atan2(4 * height * (2 * t - 1), landing - launch) * 180 / Math.PI;
  svg.querySelector(".koi")!.setAttribute("transform", `translate(${x} ${y}) rotate(${angle})`);
  svg.querySelector(".tail")!.setAttribute("transform", `rotate(${18 * Math.sin(t * 17)} -16 0)`);

  svg.querySelectorAll(".splash").forEach((splash, i) => {
    const age = Math.min(1, Math.max(0, seconds - start - i * duration + .075));
    splash.setAttribute("opacity", String(Math.min(1, age * 15) * (1 - age)));
    splash.querySelector(".rings")!.setAttribute("transform", `scale(${.2 + Math.sqrt(age)})`);
    const phase = Math.min(1, age / .48);
    splash.querySelector(".spray")!.setAttribute("transform",
      `translate(0 ${-104 * phase * (1 - phase)}) scale(${.2 + 1.2 * phase} ${1 - phase})`);
  });
}

export default function VillageFish() {
  return (
    <svg className="village-fish" viewBox="0 0 1480 405" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <clipPath id="waterline"><rect width="1480" height={surface} /></clipPath>
        <linearGradient id="koi-gold" x2="0" y2="1">
          <stop stopColor="#e65019" /><stop offset=".55" stopColor="#ff9e29" /><stop offset="1" stopColor="#fff3bf" />
        </linearGradient>
      </defs>
      <g className="jump">
        <g clipPath="url(#waterline)">
          <g className="koi" stroke="#73391e" strokeWidth="1.2" strokeLinejoin="round">
            <path className="tail" fill="#ff9b37" d="M-14 0Q-22-9-31-8L-26 0L-31 9Q-21 8-14 0Z" />
            <path fill="#ef7735" d="M-12-6Q-6-17 4-9L5-6" />
            <path fill="url(#koi-gold)" d="M-18-2C-6-13 13-15 20-2Q21 7 8 10Q-4 13-18 2Z" />
            <path fill="#fff4c8" stroke="none" d="M-9-7Q-4-10 1-10Q-4-6 3-2Q2 4-5 4Q-9 1-9-7" />
            <path fill="#ffb745" d="M3 4Q-2 12-9 10Q-6 4 3 4Z" />
            <circle cx="12" cy="-3" r="3.4" fill="#221b22" stroke="#fff8de" />
            <circle cx="13" cy="-4" r="1" fill="white" stroke="none" />
          </g>
        </g>
        {[launch, landing].map(x => (
          <g className="splash" key={x} transform={`translate(${x} ${surface})`} fill="#e5fbff">
            <g className="rings" fill="none" stroke="#e5fbff" strokeWidth="2">
              <ellipse rx="33" ry="6" /><ellipse rx="21" ry="3" />
            </g>
            <g className="spray">
              <circle cx="-24" cy="4" r="2" /><circle cx="20" cy="8" r="3" />
              <circle cx="10" cy="-7" r="2.5" /><circle cx="-11" cy="-2" r="3" />
            </g>
          </g>
        ))}
      </g>
    </svg>
  );
}
