import { useEffect, useId, useRef, useState } from "react";
import atlas from "./assets/train/Dexter-poses.png";

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const frames = [0, 1, 2, 1] as const;

const cellWidth = 512;
const cellHeight = 344;
const columns = 5;
const rows = 7;

// Each cel shares a 512 × 344 canvas and the same floor/bench contact line.
export const dexterPoses = {
  walkReach: 0, walkPass: 1, walkOpposite: 2, crouch: 3, leap: 4,
  land: 5, turnIn: 6, sit: 7, fold: 8, curl: 9,
  curlHalf: 10, sleep: 11, crouchOut: 12, exitReach: 13, exitPass: 14,
  exitOpposite: 15, lean: 16, lower: 17, settle: 18, turnOut: 19,
  stepDown: 20, exitOtherPass: 21, faceFront: 22, sitHalf: 23, sitClosed: 24,
  gatherOn: 25, launchOn: 26, arcOn: 27, reachBench: 28,
  gatherOff: 29, launchOff: 30, arcOff: 31, reachFloor: 32,
} as const;
export type DexterPose = typeof dexterPoses[keyof typeof dexterPoses];

function breathMap(ovals: string) {
  return "data:image/svg+xml," + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 344">' +
    '<defs><radialGradient id="lift"><stop stop-color="#80ef80"/>' +
    '<stop offset="1" stop-color="#808080"/></radialGradient>' +
    '<radialGradient id="ribs-front"><stop stop-color="#239880"/>' +
    '<stop offset="1" stop-color="#808080"/></radialGradient>' +
    '<radialGradient id="ribs-back"><stop stop-color="#ba9280"/>' +
    '<stop offset="1" stop-color="#808080"/></radialGradient></defs>' +
    '<rect width="512" height="344" fill="#808080"/>' + ovals + '</svg>'
  );
}

const seatedMap = breathMap(
  '<ellipse cx="155" cy="213" rx="38" ry="35" fill="url(#ribs-back)"/>' +
  '<ellipse cx="267" cy="213" rx="43" ry="38" fill="url(#ribs-front)"/>'
);
const curledMap = breathMap('<ellipse cx="203" cy="217" rx="89" ry="47" fill="url(#lift)"/>');

function useBlink(paused: boolean) {
  const [eyes, setEyes] = useState(0);
  const cycle = useRef({ frame: 0, remaining: 1300 });

  useEffect(() => {
    const blink = cycle.current;
    let timer: number | undefined;
    let deadline = 0;
    function schedule() {
      deadline = performance.now() + blink.remaining;
      timer = window.setTimeout(() => {
        blink.frame = (blink.frame + 1) % frames.length;
        setEyes(frames[blink.frame]);
        blink.remaining = blink.frame === 0 ? 1700 + Math.random() * 2100 : [0, 95, 155, 110][blink.frame];
        schedule();
      }, blink.remaining);
    }
    function cancel() {
      if (timer === undefined) return;
      clearTimeout(timer);
      timer = undefined;
      blink.remaining = Math.max(0, deadline - performance.now());
    }
    function sync() {
      cancel();
      if (reducedMotion.matches) {
        blink.frame = 0;
        blink.remaining = 1300;
        setEyes(0);
      } else if (!paused) schedule();
    }
    sync();
    reducedMotion.addEventListener("change", sync);
    return () => {
      cancel();
      reducedMotion.removeEventListener("change", sync);
    };
  }, [paused]);

  return eyes;
}

export function DexterSprite({ pose, breathing, paused = false, scale = 1 }: {
  pose: DexterPose; breathing?: "sitting" | "curled"; paused?: boolean; scale?: number;
}) {
  const id = useId();
  const x = -(pose % columns) * cellWidth;
  const y = -Math.floor(pose / columns) * cellHeight;
  const jumpScale = scale === 1 ? undefined : `translate(256 336) scale(${scale}) translate(-256 -336)`;
  const root = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const svg = root.current;
    if (!svg || !breathing) return;
    const sync = () => {
      if (paused || reducedMotion.matches) svg.pauseAnimations();
      else svg.unpauseAnimations();
      if (reducedMotion.matches) svg.setCurrentTime(0);
    };
    sync();
    reducedMotion.addEventListener("change", sync);
    return () => reducedMotion.removeEventListener("change", sync);
  }, [breathing, paused]);

  return (
    <svg ref={root} className="dexter-sprite" width={cellWidth} height={cellHeight}
      viewBox="0 0 512 344" data-pose={pose} aria-hidden="true">
      {breathing && (
        <defs>
          <filter id={id} filterUnits="userSpaceOnUse" x="0" y="0" width="512" height="344" colorInterpolationFilters="sRGB">
            <feImage href={breathing === "sitting" ? seatedMap : curledMap} x="0" y="0" width="512" height="344" result="breath" />
            <feDisplacementMap in="SourceGraphic" in2="breath" scale="0" xChannelSelector="R" yChannelSelector="G">
              <animate attributeName="scale" dur={breathing === "sitting" ? "3.8s" : "4.2s"} repeatCount="indefinite"
                values={breathing === "sitting" ? "0;24;0;0" : "0;17;0;0"} keyTimes="0;.4;.9;1" calcMode="spline"
                keySplines=".42 0 .58 1;.42 0 .58 1;0 0 1 1" />
            </feDisplacementMap>
          </filter>
        </defs>
      )}
      <svg width={cellWidth} height={cellHeight} overflow="hidden" filter={breathing ? "url(#" + id + ")" : undefined}>
        <image href={atlas} x={x} y={y} width={columns * cellWidth} height={rows * cellHeight} transform={jumpScale} />
      </svg>
    </svg>
  );
}

export default function Dexter({ paused, sleeping = false, sitting = false }: {
  paused: boolean; sleeping?: boolean; sitting?: boolean;
}) {
  const eyes = useBlink(paused || sleeping);
  const { sit, sitHalf, sitClosed, curl, curlHalf, sleep } = dexterPoses;
  const pose = sitting ? [sit, sitHalf, sitClosed][eyes] : sleeping ? sleep : [curl, curlHalf, sleep][eyes];
  return (
    <div className="cat-bench" data-posture={sitting ? "sitting" : sleeping ? "sleeping" : "resting"}
      data-eyes={sleeping ? 2 : eyes} role="img"
      aria-label={sitting ? "Dexter sitting on the bench" : sleeping ? "Dexter napping on the bench" : "Dexter curled up on the bench"}>
      <DexterSprite pose={pose} paused={paused} breathing={sitting ? "sitting" : "curled"} />
    </div>
  );
}
