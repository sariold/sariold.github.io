import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Dexter, { DexterSprite, dexterPoses as pose, type DexterPose } from "./Dexter";

export type CatPosture = "away" | "sitting" | "sleeping" | "resting";

const walkTime = 1720;
const jumpTime = 820;
const landing = walkTime + jumpTime;
const turnTime = 720;
const napTime = 1305;
const curlTime = 1040;
const wakeTime = 870;
const blinkTime = 415;
const jumpOn = [pose.gatherOn, pose.launchOn, pose.arcOn, pose.reachBench, pose.land];
const jumpOff = [pose.gatherOff, pose.launchOff, pose.arcOff, pose.reachFloor, pose.exitPass];
const stride = [pose.walkReach, pose.walkPass, pose.walkOpposite, pose.walkPass];
const exitStride = [pose.exitReach, pose.exitPass, pose.exitOpposite, pose.exitOtherPass];
const curl = [pose.sit, pose.lean, pose.lower, pose.fold, pose.settle, pose.curl];
const wakeFromSleep = [pose.sleep, pose.curlHalf, ...curl.slice().reverse()];
const wakeFromRest = curl.slice().reverse();
const nap = [...curl, pose.curlHalf, pose.sleep];
const openEyes = [pose.sleep, pose.curlHalf, pose.curl];
const closeEyes = openEyes.slice().reverse();

function transition(from: CatPosture, to: CatPosture) {
  if (from === to || from === "away") return;
  if (to === "sleeping") return from === "sitting"
    ? { cels: nap, duration: napTime, label: "Dexter curls up and falls asleep" }
    : { cels: closeEyes, duration: blinkTime, label: "Dexter closes his eyes" };
  if (to === "resting") return from === "sitting"
    ? { cels: curl, duration: curlTime, label: "Dexter curls up" }
    : { cels: openEyes, duration: blinkTime, label: "Dexter opens his eyes" };
}
const stepTime = walkTime / (4 * stride.length);
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const ease = (n: number) => n * n * (3 - 2 * n);

function cel(sequence: DexterPose[], fraction: number) {
  return sequence[Math.min(sequence.length - 1, Math.floor(fraction * sequence.length))];
}

function BenchPose({ pose, label }: { pose: DexterPose; label: string }) {
  return (
    <div className="cat-bench" data-posture="transition" role="img" aria-label={label}>
      <DexterSprite pose={pose} />
    </div>
  );
}

type TripProps = {
  from: CatPosture;
  to: CatPosture;
  paused: boolean;
  hurry: boolean;
  onCrossing: (crossing: boolean) => void;
};

export default function DexterTrip({ from, to, paused, hurry, onCrossing }: TripProps) {
  const boarding = from === "away" && to === "sitting";
  const leaving = from !== "away" && to === "away";
  const wake = from === "sitting" ? 0 : wakeTime;
  const bench = transition(from, to);
  const length = boarding ? landing + turnTime : leaving ? wake + turnTime + landing : bench?.duration ?? 0;
  const [elapsed, setElapsed] = useState(() => reduced.matches ? length : 0);
  const clock = useRef(elapsed);
  // Finish a pose change before another route selection can replace its starting pose.
  const crossing = elapsed < length;
  useLayoutEffect(() => onCrossing(crossing), [crossing, onCrossing]);

  useEffect(() => {
    const finishWithoutMotion = () => {
      if (!reduced.matches) return;
      clock.current = length;
      setElapsed(length);
    };
    reduced.addEventListener("change", finishWithoutMotion);
    return () => reduced.removeEventListener("change", finishWithoutMotion);
  }, [length]);

  useEffect(() => {
    if (clock.current >= length || paused) return;
    let frame: number;
    let last = performance.now();
    function tick(now: number) {
      const delta = Math.min(64, Math.max(0, now - last));
      last = now;
      clock.current = Math.min(length, clock.current + delta * (hurry ? 3 : 1));
      setElapsed(clock.current);
      if (clock.current < length) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [length, paused, hurry]);

  if (elapsed >= length) {
    return to === "away" ? null : <Dexter paused={paused} sitting={to === "sitting"} sleeping={to === "sleeping"} />;
  }
  if (bench) return <BenchPose pose={cel(bench.cels, elapsed / length)} label={bench.label} />;

  if (leaving && elapsed < wake) {
    return <BenchPose pose={cel(from === "sleeping" ? wakeFromSleep : wakeFromRest, elapsed / wake)} label="Dexter gets up" />;
  }

  const turnStarts = leaving ? wake : landing;
  const turning = elapsed >= turnStarts && elapsed < turnStarts + turnTime;
  if (turning) {
    const turn = leaving ? [pose.sit, pose.turnOut, pose.crouchOut, pose.gatherOff] : [pose.land, pose.turnIn, pose.sit, pose.sit];
    return <BenchPose pose={cel(turn, (elapsed - turnStarts) / turnTime)} label="Dexter turns on the bench" />;
  }

  const travel = leaving ? elapsed - wake - turnTime : elapsed;
  const step = (gait: DexterPose[], time: number) => gait[Math.floor(time / stepTime) % gait.length];
  const jump = (leaving ? travel : travel - walkTime) / jumpTime;
  const airborne = jump >= .2 && jump < .8;
  // Keep the paw line planted while matching the smaller drawings to the walking cels.
  const jumpScale = 1 + .14 * ease(clamp(jump / .25)) * ease(clamp((.85 - jump) / .2));
  let currentPose: DexterPose;
  if (leaving) {
    currentPose = jump < 1 ? cel(jumpOff, jump) : step(exitStride, travel - jumpTime);
  } else {
    currentPose = jump < 0 ? step(stride, travel) : cel(jumpOn, jump);
  }

  return (
    <div className="cat-passage" role="img"
      aria-label={leaving ? "Dexter jumps from the bench and walks off the train" : "Dexter walks in and jumps onto the bench"}>
      <div className="cat-trip" data-airborne={airborne || undefined} style={{
        animationName: leaving ? "threshold-exit" : "threshold",
        animationDuration: landing + "ms",
        animationDelay: -travel + "ms",
      }}>
        <DexterSprite pose={currentPose} scale={jumpScale} />
      </div>
    </div>
  );
}
