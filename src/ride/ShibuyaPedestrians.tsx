import { useLayoutEffect, useRef } from "react";
import sprites from "./assets/parallax/shibuya-pedestrians.png";

// Endpoints are registered to the crosswalks in the Shibuya middle layer.
const pedestrians = [
  { from: [281, 454], to: [451, 449], height: [23, 22], duration: 10900, offset: 2900, row: 0, wait: 0 },
  { from: [450, 444], to: [270, 445], height: [22, 23], duration: 10800, offset: 1400, row: 5, wait: 220 },
  { from: [478, 450], to: [813, 441], height: [24, 23], duration: 17400, offset: 3900, row: 3 },
  { from: [802, 452], to: [529, 460], height: [24, 26], duration: 14800, offset: 750, row: 4 },
  { from: [532, 505], to: [216, 483], height: [30, 25], duration: 14800, offset: 1200, row: 1 },
  { from: [276, 552], to: [550, 456], height: [36, 25], duration: 13700, offset: 2300, row: 3, wait: 300 },
  { from: [546, 452], to: [280, 561], height: [25, 36], duration: 14400, offset: 3300, row: 4, wait: 410 },
  { from: [297, 553], to: [590, 449], height: [34, 25], duration: 18100, offset: 4230, row: 3 },
  { from: [285, 477], to: [608, 455], height: [26, 34], duration: 14800, offset: 1630, row: 2 },
  { from: [691, 513], to: [418, 446], height: [34, 26], duration: 17800, offset: 3850, row: 5 },
  { from: [335, 457], to: [497, 449], height: [20, 22], duration: 15700, offset: 3140, row: 2 },
  { from: [504, 457], to: [297, 461], height: [23, 26], duration: 14300, offset: 1750, row: 4 },
  { from: [353, 539], to: [638, 460], height: [32, 24], duration: 15000, offset: 2250, row: 0 },
  { from: [591, 462], to: [356, 535], height: [26, 31], duration: 15100, offset: 1620, row: 1 },
  { from: [650, 544], to: [350, 477], height: [36, 25], duration: 16000, offset: 2520, row: 4 },
  { from: [365, 483], to: [658, 539], height: [25, 35], duration: 17100, offset: 4060, row: 2 },
  { from: [543, 517], to: [813, 469], height: [32, 27], duration: 14900, offset: 1390, row: 0 },
  { from: [854, 479], to: [607, 463], height: [26, 24], duration: 14700, offset: 1080, row: 4 },
  // Keep the sidewalks moving independently of the crossing signal.
  { from: [176, 467], to: [264, 446], height: [28, 21], duration: 14600, offset: 1950, row: 3 },
  { from: [249, 451], to: [174, 469], height: [22, 29], duration: 14100, offset: 1700, row: 5 },
  { from: [575, 450], to: [478, 441], height: [26, 23], duration: 14800, offset: 1900, row: 4 },
  { from: [668, 454], to: [790, 438], height: [26, 21], duration: 16300, offset: 3700, row: 3 },
  { from: [847, 436], to: [723, 444], height: [19, 23], duration: 14500, offset: 500, row: 4 },
  { from: [912, 525], to: [893, 461], height: [37, 27], duration: 15200, offset: 2450, row: 1 },
  { from: [880, 479], to: [915, 538], height: [29, 39], duration: 14600, offset: 1170, row: 2 },
  { from: [417, 436], to: [562, 447], height: [17, 25], duration: 16500, offset: 3260, row: 0 },
  { from: [569, 445], to: [418, 431], height: [24, 17], duration: 15000, offset: 2570, row: 5 },
  { from: [374, 424], to: [488, 437], height: [14, 21], duration: 15600, offset: 1860, row: 3 },
  { from: [780, 433], to: [885, 428], height: [20, 16], duration: 15900, offset: 2660, row: 2 },
  { from: [868, 429], to: [773, 438], height: [17, 20], duration: 16200, offset: 3380, row: 1 },
  { from: [124, 526], to: [46, 551], height: [34, 39], duration: 14200, offset: 930, row: 5 },
  { from: [73, 522], to: [157, 507], height: [36, 32], duration: 15800, offset: 2820, row: 0 },
] as const;

// Riders in the crossing group start behind the two curbs during the vehicle phase.
const vehiclePhaseCurbs = [
  [251, 447], [459, 440], [495, 444], [737, 438], [602, 445], [243, 451],
  [549, 442], [233, 447], [221, 455], [806, 434], [258, 444], [516, 444],
  [235, 447], [631, 448], [683, 446], [229, 452], [702, 443], [773, 436],
] as const;

// These far-side paths remain clear of the car's foreground lane.
const farSidePaths: Partial<Record<number, readonly [readonly [number, number], readonly [number, number]]>> = {
  2: [[484, 444], [722, 445]],
  3: [[738, 449], [478, 448]],
  6: [[555, 449], [423, 445]],
  9: [[646, 453], [420, 447]],
  10: [[289, 453], [486, 449]],
  11: [[460, 432], [387, 419]],
  13: [[544, 451], [738, 446]],
  14: [[796, 451], [594, 453]],
  15: [[385, 447], [572, 453]],
  16: [[819, 440], [678, 448]],
  17: [[890, 444], [647, 451]],
  23: [[920, 443], [880, 439]],
  24: [[879, 449], [924, 446]],
  30: [[154, 478], [101, 491]],
};

const spriteWidth = 56;
const spriteHeight = 96;
const spriteRows = 6;
const slowingTime = 680;
const motionQuery = "(prefers-reduced-motion: no-preference)";

export default function ShibuyaPedestrians({ paused, arrived, walkSignal, vehiclePass }: {
  paused: boolean; arrived: boolean; walkSignal: boolean; vehiclePass: boolean;
}) {
  const street = useRef<SVGSVGElement>(null);
  const elapsed = useRef(0);
  const crossingStart = useRef<number | null>(null);

  useLayoutEffect(() => {
    const shapes = street.current?.querySelectorAll(".shibuya-walker");
    if (!shapes) return;
    const figures = shapes;
    // The station artwork covers the street at arrival, so the next pass can reset out of sight.
    if (arrived) {
      elapsed.current = 0;
      crossingStart.current = null;
    } else if (walkSignal && crossingStart.current === null) {
      crossingStart.current = elapsed.current;
    }
    const media = matchMedia(motionQuery);
    let frame: number;
    let last = 0;

    function paint() {
      figures.forEach((figure, index) => {
        const pedestrian = pedestrians[index];
        const { height, duration, offset } = pedestrian;
        const farSide = vehiclePass ? farSidePaths[index] : undefined;
        const curb = vehiclePass && !farSide ? vehiclePhaseCurbs[index] ?? (index >= 30 ? [pedestrian.from[0], 465] : undefined) : undefined;
        const from = farSide?.[0] ?? curb ?? pedestrian.from;
        const to = farSide?.[1] ?? pedestrian.to;
        const wait = "wait" in pedestrian ? pedestrian.wait : curb ? index % 5 * 105 : undefined;
        const walking = wait !== undefined
          ? Math.max(0, elapsed.current - (crossingStart.current ?? elapsed.current) - wait) * (curb ? 1.55 : 1)
          : elapsed.current + offset;
        const time = Math.min(walking, duration);
        const slowing = Math.max(0, time - (duration - slowingTime));
        const distance = time - slowing ** 2 / (2 * slowingTime);
        const fullDistance = duration - slowingTime / 2;
        const progress = distance / fullDistance;
        const x = from[0] + (to[0] - from[0]) * progress;
        const y = from[1] + (to[1] - from[1]) * progress;
        const scale = (height[0] + (height[1] - height[0]) * progress) / spriteHeight;
        const step = walking === 0 || walking >= duration ? 3 : (3 + Math.floor(distance / 210)) % 4;

        figure.setAttribute("transform", `translate(${x} ${y}) scale(${scale})`);
        figure.querySelector("image")!.setAttribute("x", String(-step * spriteWidth));
      });
    }

    function tick(now: number) {
      if (!media.matches) return;
      if (last) elapsed.current += Math.min(64, now - last);
      last = now;
      paint();
      frame = requestAnimationFrame(tick);
    }

    function sync() {
      cancelAnimationFrame(frame);
      last = 0;
      if (media.matches && !paused && !arrived) frame = requestAnimationFrame(tick);
    }

    paint();
    sync();
    media.addEventListener("change", sync);
    return () => {
      cancelAnimationFrame(frame);
      media.removeEventListener("change", sync);
    };
  }, [arrived, paused, vehiclePass, walkSignal]);

  return (
    <svg ref={street} className="shibuya-pedestrians" viewBox="0 0 980 653" preserveAspectRatio="none" aria-hidden="true">
      <g className="shibuya-crossing-signal" data-walk={walkSignal}>
        {!walkSignal && <>
          <ellipse cx="291" cy="358.5" rx="5.3" ry="5.9" fill="#393331" />
          <ellipse cx="259.5" cy="358.5" rx="4" ry="5.2" fill="#65ac91" />
        </>}
        {walkSignal && <>
          <rect x="137.5" y="429.5" width="10" height="11" rx="1.1" fill="#303538" />
          <circle cx="143.6" cy="443.6" r="1" fill="#b7edc2" />
          <path d="M143.5 445.3L142.8 447.6L140.8 450.6M142.9 447.5L145.5 450.9M143.3 445.9L145.2 446.8"
            fill="none" stroke="#a1dfb1" strokeWidth="1.1" strokeLinecap="round" />
        </>}
      </g>
      {pedestrians.map(({ row, offset }) => (
        <g className="shibuya-walker" key={offset} opacity="1">
          <ellipse rx="16" ry="4.5" fill="#221e27" opacity=".19" />
          <svg x={-spriteWidth / 2} y={-94} width={spriteWidth} height={spriteHeight} overflow="hidden">
            <image href={sprites} y={-row * spriteHeight} width={spriteWidth * 4} height={spriteHeight * spriteRows} />
          </svg>
        </g>
      ))}
    </svg>
  );
}
