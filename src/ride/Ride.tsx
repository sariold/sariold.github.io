import { useSyncExternalStore, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { FiMoreHorizontal, FiArrowUpRight, FiArrowRight, FiLinkedin, FiMail, FiMoon, FiSun, FiPause, FiPlay, FiRotateCcw, FiSkipForward } from "react-icons/fi";
import { FaTrain } from "react-icons/fa";
import cabin from "./assets/train/cabin.png";
import left from "./assets/train/door-left.png";
import right from "./assets/train/door-right.png";
import lcd from "./assets/train/lcd-blank.png";
import VillageFish, { paintFish } from "./VillageFish";
import ThemeMusic, { type RideAudio } from "./ThemeMusic";
import DexterTrip, { type CatPosture } from "./DexterTrip";
import dexterAtlas from "./assets/train/Dexter-poses.png";
import { fishingVillage, layersFor, Platform, resume, stops, type PlatformPhase } from "./Stations";
import nightEntrance from "./assets/tunnels/night-entrance.png";
import nightExit from "./assets/tunnels/night-exit.png";
import entrance from "./assets/tunnels/day-entrance.png";
import interior from "./assets/tunnels/interior.png";
import exit from "./assets/tunnels/day-exit.png";

import StrapRail from "./StrapRail";
import ShibuyaBillboards from "./ShibuyaBillboards";
import ShibuyaPedestrians from "./ShibuyaPedestrians";
import ShibuyaCar from "./ShibuyaCar";
import { paintShibuyaCar, shibuyaCarColors, type ShibuyaCarColor } from "./ShibuyaCar";
import AirportTaxiway from "./AirportTaxiway";
import Newspaper from "./Newspaper";
import "./ride.css";
import "./books.css";
import "./stations.css";
import MobileDetails from "./MobileDetails";
import "./mobile.css";

const motion = matchMedia("(prefers-reduced-motion: reduce)");
const brake = 8;
const stop = 11.5;
const doorStart = stop + 0.5;
const railFadeEnd = stop - 0.5;
const chimeStart = doorStart - 0.87;
const end = doorStart + 1;
const travel = brake + (stop - brake) / 2;
const lcdNextStopPanels = 3;
const shibuyaCarEnter = -.9;
const shibuyaCarExit = 4.65;
const clamp = (n: number) => Math.min(1, Math.max(0, n));
const ease = (t: number) => t * t * (3 - 2 * t);
const curve = (t: number, a: number, b: number, c: number, d: number) =>
  (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t ** 2 * c + t ** 3 * d;
const curveTangent = (t: number, a: number, b: number, c: number, d: number) =>
  (1 - t) ** 2 * (b - a) + 2 * (1 - t) * t * (c - b) + t ** 2 * (d - c);

// Left to right. Keep the small differences repeatable across pause and replay.
const straps = [
  { phase: 0.15, delay: 0.08, gain: 1 },
  { phase: 0.84, delay: 0.02, gain: 0.94 },
  { phase: -0.42, delay: 0.15, gain: 1.04 },
  { phase: 0.62, delay: 0, gain: 0.98 },
  { phase: -0.26, delay: 0.12, gain: 1.06 },
];

function paintStraps(root: HTMLElement, seconds: number, moving: number, direction: number) {
  const cruise = ease(clamp(moving / 0.5)) * (1 - ease(clamp(seconds - brake)));
  const pulse = (start: number, finish: number) =>
    Math.sin(Math.PI * clamp((seconds - start) / (finish - start))) ** 2;

  root.querySelectorAll<SVGGElement>(".strap").forEach((strap, i) => {
    const { phase, delay, gain } = straps[i];
    const sway = 1.85 * Math.sin(moving * 3.4 + phase) + 0.55 * Math.sin(moving * 5.1 - phase);
    // Shorten the delayed rebounds to settle before the doors open.
    const turn = stop + delay / 2;
    const angle = cruise * sway + direction * (2.2 * pulse(turn, doorStart) - 6 * pulse(brake + delay, turn));
    strap.style.setProperty("--strap-angle", gain * angle + "deg");
  });
}

const departureDuration = 3.6;
const doorCloseStart = -departureDuration - 1;
const departureChimeStart = doorCloseStart - 0.87;
// The scenery is not tileable. Wider layers travel farther during the same pass.
const layerWidths = [116, 148, 195];
const approachTunnel = 4.6;
const tunnelDuration = 4.8;
const tunnelMidpoint = approachTunnel + tunnelDuration / 2;

// Compress the long cruise more than the braking and door animations.
function expressSpeed(time: number) {
  const moving = ease(clamp((time + departureDuration) / 0.6));
  const slowing = ease(clamp((time - approachTunnel - tunnelDuration / 2) / 1.5));
  return 1.7 + 2.1 * moving * (1 - slowing);
}

type Journey = {
  express: boolean;
  restart?: boolean;
  cruiseOffset?: number;
  from: number;
  to: number;
  startProgress: number;
  lcdStart: number;
  // Keep the scenery, portal and ticker in place when the next stop changes mid-ride.
  reroute?: { elapsed: number; pan: number; portalDirection: number; lcdOffset: number };
};

function paint(root: HTMLElement, elapsed: number, journey: Journey, viaVillage: boolean) {
  const ticker = root.querySelector<HTMLElement>(".lcd-roll")!;
  const arrivalCaption = ticker.lastElementChild as HTMLElement;
  const { reroute } = journey;
  const tickerStart = reroute?.elapsed ?? journey.lcdStart;
  const tickerEnd = viaVillage ? tunnelMidpoint : end;
  const tickerProgress = clamp((elapsed - tickerStart) / (tickerEnd - tickerStart));
  const initialOffset = reroute?.lcdOffset ?? 0;
  const lcdOffset = initialOffset + (arrivalCaption.offsetLeft - initialOffset) * tickerProgress;
  ticker.style.transform = `translateX(${-lcdOffset}px)`;
  // A departure begins one second before the platform starts moving.
  const wrap = journey.restart && journey.from === stops.length;
  const backwards = journey.restart ? !wrap && elapsed < 0 : journey.to < journey.from;
  const direction = backwards ? -1 : 1;
  const seconds = Math.max(0, elapsed);
  // Integral of a smoothstep velocity curve, measured in seconds at cruise speed.
  const t = clamp((seconds - brake) / (stop - brake));
  const distance = Math.min(seconds, brake) + (stop - brake) * (t - t ** 3 + t ** 4 / 2);
  const remaining = travel - distance;
  const shift = (selector: string, x: number, y = 0) => {
    root.querySelector<HTMLElement>(selector)!.style.transform =
      `translate3d(${x}%, ${y}%, 0)`;
  };
  const departing = root.querySelector<HTMLElement>(".departing");
  const leaving = elapsed < 0 && departing !== null;
  const exitProgress = clamp(1 + elapsed / departureDuration);
  const departureTime = departing ? departureDuration : 0;
  const sceneryDistance = distance + departureTime * exitProgress;
  const progress = sceneryDistance / (travel + departureTime);
  const start = Math.max(-departureTime / 2, reroute?.elapsed ?? -departureTime);
  const finish = tunnelMidpoint;
  // Run through the same unmirrored artwork from the opposite edge on the return.
  const origin = reroute && reroute.elapsed > -departureTime / 2
    ? reroute.pan : direction === 1 ? 0 : 1;
  const endpoint = direction === 1 ? 1 : 0;
  // At Welcome the marker changes direction. Ease the view to rest there too.
  const pan = journey.restart && !wrap
    ? (backwards ? 0.2 * ease(1 - exitProgress) : ease(clamp(seconds / finish)))
    : origin + (endpoint - origin) * clamp((elapsed - start) / (finish - start));
  layerWidths.forEach((width, i) => {
    shift(".layer-" + i, -100 * pan * (width - 100) / width);
  });
  const fish = root.querySelector<SVGSVGElement>(".village-fish");
  if (fish) paintFish(fish, elapsed);
  if (root.classList.contains("airport-pass")) {
    const taxi = clamp(seconds / 3.2);
    const bridge = ease(clamp((seconds - 3.45) / 0.8));
    root.style.setProperty("--airport-taxi", 175 * (1 - taxi) ** 2 + "px");
    root.style.setProperty("--airport-bridge-progress", String(bridge));
  }
  // Positions are in window widths. The opaque wall sits between overlapping portals.
  // Reuse the same three-panel tunnel twice. It resets offscreen between passes.
  const pass = leaving ? exitProgress : clamp((distance - approachTunnel) / tunnelDuration);
  const portalDirection = reroute && (leaving || reroute.elapsed >= approachTunnel)
    ? reroute.portalDirection : direction;
  shift(".tunnel", (1 - 3.5 * (portalDirection === 1 ? pass : 1 - pass)) * 100);
  // At halfway the opaque interior fills both windows. Swap only under cover.
  if (departing) {
    const offset = exitProgress < 0.5 ? -5 * (exitProgress * 2) ** 2 : -100;
    departing.style.setProperty("--offset", portalDirection * offset + "%");
  }
  const destination = root.querySelector<HTMLElement>(".destination")!;
  const offset = leaving || pass < 0.5 ? 100 : Math.min(5.6, remaining * 5);
  destination.style.setProperty("--offset", direction * offset + "%");
  const tunnelLight = ease(clamp((pass - .14) / .26)) * ease(clamp((.94 - pass) / .27));
  const streetLight = leaving ? ease(clamp((pass - .76) / .22)) : 1 - ease(clamp((pass - .12) / .32));
  root.style.setProperty("--tunnel-reflection", String(tunnelLight));
  root.style.setProperty("--street-reflection", String(streetLight));
  root.style.setProperty("--billboard-light-x", 54 - pan * 92 + "%");
  const vehiclePass = root.hasAttribute("data-shibuya-vehicle");
  const car = root.querySelector<HTMLCanvasElement>(".shibuya-car");
  const carColor = car?.dataset.color as ShibuyaCarColor | undefined;
  if (car && carColor) {
    const sweep = clamp((elapsed - shibuyaCarEnter) / (shibuyaCarExit - shibuyaCarEnter));
    const entry = clamp(sweep / .52);
    const exit = clamp((sweep - .52) / .48);
    const slide = Math.sin(Math.PI * clamp((sweep - .37) / .43)) ** 2;
    // Coordinates use the street artwork's 980 × 653 grid. The first curve brings the car
    // around the left corner, and the second carries it through the intersection to the right.
    const t = exit || entry;
    const laneX: readonly [number, number, number, number] = exit ? [462, 591, 797, 1018] : [258, 281, 322, 462];
    const laneY: readonly [number, number, number, number] = exit ? [502, 512, 481, 474] : [408, 428, 491, 502];
    const x = curve(t, ...laneX);
    const y = curve(t, ...laneY);
    const perspective = ease(clamp((y - 408) / (502 - 408)));
    const scale = .23 + .79 * perspective - .075 * ease(exit);
    const grade = curveTangent(t, ...laneY) / curveTangent(t, ...laneX);
    // Convert the street tangent into a heading. The front wheels countersteer through the slide.
    const heading = Math.atan(grade * .74) - .27 * slide;
    car.style.left = x / 980 * 100 + "%";
    car.style.top = y / 653 * 100 + "%";
    car.style.visibility = sweep > 0 && sweep < 1 ? "visible" : "hidden";
    car.style.transform = `translate(-50%, -72.22%) scale(${scale})`;
    if (sweep > 0 && sweep < 1) {
      const texture = car.nextElementSibling as HTMLImageElement;
      paintShibuyaCar(car, texture, carColor, heading, (x - 258) * -.215, .20 * slide);
    }
    root.style.setProperty("--shibuya-haze-x", (x - 32 - 13 * slide) / 980 * 100 + "%");
    root.style.setProperty("--shibuya-haze-y", (y + 3 * slide) / 653 * 100 + "%");
    root.style.setProperty("--shibuya-haze-opacity", String(slide * .34));
  }
  const pulse = Math.sin(Math.PI * clamp((seconds - stop) / 0.46)) ** 2;
  shift(".cabin", -0.42 * direction * pulse, 0.32 * pulse);
  paintStraps(root, seconds, seconds + departureTime * exitProgress + (journey.cruiseOffset ?? 0), direction);
  const opening = ease(clamp(-elapsed - departureDuration)) + ease(clamp(seconds - doorStart));
  shift(".left", -101 * opening);
  shift(".right", 101 * opening);
  const draft = clamp((seconds - doorStart) / .9);
  const flutter = Math.sin(Math.PI * draft) ** 2 * (.72 + .28 * Math.cos(3 * Math.PI * draft));
  const paper = root.querySelector("[data-paper-bend]");
  const bend = !motion.matches ? (flutter * 76).toFixed(2) : "0.00";
  if (paper?.getAttribute("scale") !== bend) paper?.setAttribute("scale", bend);
  const fraction = clamp((progress - journey.startProgress) / (1 - journey.startProgress));
  let position = journey.from + fraction * (journey.to - journey.from);
  if (journey.restart) {
    position = leaving ? journey.from * (1 - ease(exitProgress)) : distance / travel;
    // GitHub restarts at Welcome and stays there through Fishing Village.
    if (viaVillage || (wrap && leaving)) position = 0;
  }
  root.style.setProperty("--position", position * 100 / stops.length + "%");
  // Enable platform controls only after the tunnel has cleared the center of the window.
  const platformPhase: PlatformPhase = leaving || pass < .94 ? "hidden" : seconds < stop ? "approach" : "stopped";
  const walkSignal = vehiclePass
    ? elapsed >= shibuyaCarExit + .2 && distance < approachTunnel + tunnelDuration / 2
    : elapsed >= .55 && distance < approachTunnel + 1;
  return { position, progress, pan, portalDirection, lcdOffset, platformPhase, walkSignal };
}

const contacts = <>
  <a className="play contact" href="mailto:diego@sariol.dev" aria-label="Email" title="Email"><FiMail /><span className="contact-name">Email</span></a>
  <a className="play contact" href="https://linkedin.com/in/sariold" target="_blank" rel="noopener" aria-label="LinkedIn" title="LinkedIn"><FiLinkedin /><span className="contact-name">LinkedIn</span></a>
</>;

const compactLayout = matchMedia("(max-width: 960px)");
function subscribeLayout(update: () => void) {
  compactLayout.addEventListener("change", update);
  return () => compactLayout.removeEventListener("change", update);
}

export default function Ride() {
  const compact = useSyncExternalStore(subscribeLayout, () => compactLayout.matches);
  const root = useRef<HTMLElement>(null);
  const time = useRef(0);
  const sound = useRef<RideAudio>(null);
  const journey = useRef<Journey>({ express: false, from: 0, to: 1, startProgress: 0, lcdStart: 0 });
  const marker = useRef({ position: 0, progress: 0, pan: 0, portalDirection: 1, lcdOffset: 0, platformPhase: "hidden" as PlatformPhase, walkSignal: false });
  const [platformPhase, setPlatformPhase] = useState<PlatformPhase>("hidden");
  const [walkSignal, setWalkSignal] = useState(false);
  const [restart, setRestart] = useState(false);
  const [welcomeRun, setWelcomeRun] = useState(0);
  const [landscape, setLandscape] = useState<typeof stops[number] | typeof fishingVillage>(stops[0]);
  const [shibuyaCar, setShibuyaCar] = useState<ShibuyaCarColor | null>(null);
  const [arrived, setArrived] = useState(motion.matches);
  const [manualPlay, setManualPlay] = useState(false);
  const [paused, setPaused] = useState(false);
  const [ready, setReady] = useState(false);
  const [night, setNight] = useState(() => {
    const hour = new Date().getHours();
    return hour < 6 || hour >= 18;
  });
  const [index, setIndex] = useState(0);
  const [previous, setPrevious] = useState<number | null>(null);
  const [{ from: catFrom, backwards }, setCatTrip] = useState<{ from: CatPosture; backwards: boolean }>({
    from: "away", backwards: false,
  });
  const [crossing, setCrossing] = useState(false);
  const crossingNow = useRef(false);
  const trackCrossing = useCallback((value: boolean) => {
    crossingNow.current = value;
    setCrossing(value);
  }, []);
  const [pending, setPending] = useState<{ destination: number; express: boolean } | null>(null);
  const [flightFrame, setFlightFrame] = useState(-1);
  const stopInfo = stops[index];
  const viaVillage = restart && landscape === fishingVillage && !arrived;
  const routeTarget = viaVillage ? 0 : index + 1;
  // Skipped platforms never board or discharge Dexter. An onboard cat can still change pose.
  let catTo = catFrom;
  if (arrived) {
    if (catFrom === "away") {
      if (stopInfo.name === "Airport") catTo = "sitting";
    } else if (!backwards) {
      if (stopInfo.name === "Info Center") catTo = "sleeping";
      if (stopInfo.name === "Library") catTo = "resting";
      if (stopInfo.name === "GitHub") catTo = "away";
    }
  }
  const layers = layersFor(landscape, night);

  useLayoutEffect(() => {
    const change = () => {
      setManualPlay(false);
      if (motion.matches) {
        setPaused(false);
        setArrived(true);
      }
    };
    change();
    motion.addEventListener("change", change);
    return () => motion.removeEventListener("change", change);
  }, []);

  const paintFrame = useCallback((scene: HTMLElement) => {
    const next = paint(scene, time.current, journey.current, viaVillage);
    if (next.platformPhase !== marker.current.platformPhase) setPlatformPhase(next.platformPhase);
    if (next.walkSignal !== marker.current.walkSignal) setWalkSignal(next.walkSignal);
    marker.current = next;
  }, [viaVillage]);

  useLayoutEffect(() => {
    const scene = root.current!;
    let cancelled = false;
    setReady(false);
    paintFrame(scene);
    const images = Array.from(scene.querySelectorAll("img"));
    void Promise.allSettled(images.map(img => img.decode())).then(() => {
      if (!cancelled) setReady(true);
    });
    return () => { cancelled = true; };
  }, [index, night, previous, landscape, paintFrame]);

  // Warm the next stop while reading the ticket, before departure.
  useEffect(() => {
    if (!ready || !arrived) return;
    const next = stops[(index + 1) % stops.length];
    const views = index === stops.length - 1 ? [fishingVillage, next] : [next];
    for (const src of [night ? next.nightArt : next.art, ...views.flatMap(view => layersFor(view, night))]) {
      const img = new Image();
      img.fetchPriority = "low";
      img.src = src;
    }
  }, [ready, night, index, arrived]);

  useEffect(() => {
    if (paused || arrived || !ready) return;
    function playbackRate(at: number) {
      return journey.current.express && at >= doorCloseStart ? expressSpeed(at) : 1;
    }
    let lastFrame = performance.now();
    let frame: number;
    function tick(now: number) {
      const before = time.current;
      const speed = playbackRate(before);
      const elapsed = before + speed * Math.max(0, Math.min(64, now - lastFrame)) / 1000;
      if (viaVillage && elapsed >= tunnelMidpoint) {
        // Both tunnel passes cover the windows at 50%. Join them here so the
        // airport gets a full taxiway pass without replaying the chime or doors.
        const offset = tunnelMidpoint + departureDuration / 2;
        time.current = elapsed - offset;
        journey.current.cruiseOffset = offset;
        journey.current.lcdStart = -departureDuration / 2;
        setLandscape(stops[0]);
        return;
      }
      time.current = elapsed;
      lastFrame = now;
      paintFrame(root.current!);
      const crossed = (at: number) => before <= at && elapsed > at;
      const cue = crossed(chimeStart) || crossed(departureChimeStart) ? "chime"
        : crossed(doorStart) || crossed(doorCloseStart) ? "door" : undefined;
      const cueRate = cue === "door" ? playbackRate(elapsed) : 1;
      const rolling = ease(clamp((elapsed + (previous !== null ? departureDuration : 0)) / 0.9));
      const braking = ease(clamp((elapsed - brake) / (railFadeEnd - brake)));
      sound.current?.frame(rolling * (1 - braking), cue, cueRate);
      // Drive the flaps from the ride clock so pauses and lighting changes keep their place.
      if (stopInfo.name === "Airport" && time.current >= brake) {
        setFlightFrame(Math.floor((time.current - brake) / 0.17));
      }
      if (time.current >= end) setArrived(true);
      else frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [ready, paused, arrived, stopInfo, paintFrame, previous, viaVillage]);

  const selectScenery = useCallback((view: typeof landscape) => {
    setLandscape(view);
    setWalkSignal(false);
    // Choose once per nighttime pass. Repaints and lighting toggles reuse the same result.
    const eligible = night && !motion.matches && view.scene === "shibuya";
    setShibuyaCar(eligible
      ? shibuyaCarColors[Math.floor(Math.random() * shibuyaCarColors.length)] : null);
  }, [night]);

  const visit = useCallback((destination: number, express = true, play = manualPlay) => {
    const welcome = destination === -1;
    if (destination === index) {
      setPending(null);
      if (!arrived) {
        journey.current.express = true;
        setPaused(false);
      }
      return;
    }
    // Once the entrance tunnel is in play, keep the selected platform and door sequence intact.
    if ((!motion.matches || play) && (crossingNow.current || (!arrived && (welcome || time.current >= approachTunnel)))) {
      setPending({ destination, express });
      setPaused(false);
      return;
    }

    const target = welcome ? 0 : destination;
    const current = marker.current;
    // Scenery belongs to a stretch of track, keyed by its higher-numbered stop.
    const segment = Math.max(target, arrived ? index : previous ?? index);
    const from = arrived ? index + 1 : current.position;
    let startProgress = 0;
    let lcdStart = journey.current.lcdStart;
    let reroute: Journey["reroute"];
    if (welcome) {
      sound.current?.silenceEffects();
      setWelcomeRun(run => run + 1);
      time.current = arrived ? departureChimeStart : 0;
      lcdStart = time.current;
      setPrevious(arrived ? index : null);
      selectScenery(index === stops.length - 1 ? fishingVillage : stops[0]);
    } else if (!arrived) {
      // Change visible scenery only before the train starts moving.
      startProgress = current.progress;
      if (time.current <= -departureDuration && stops[segment] !== landscape) selectScenery(stops[segment]);
      if (time.current > -departureDuration) {
        reroute = { elapsed: time.current, pan: current.pan, portalDirection: current.portalDirection, lcdOffset: current.lcdOffset };
      }
    } else {
      sound.current?.silenceEffects();
      time.current = departureChimeStart;
      lcdStart = time.current;
      setPrevious(index);
      selectScenery(stops[segment]);
    }
    // Returning through Welcome changes the route, not who is on board.
    setCatTrip({ from: catTo, backwards: target + 1 < from });
    setRestart(welcome);
    journey.current = { restart: welcome, express: express && !welcome, from, to: target + 1, startProgress, lcdStart, reroute };
    setIndex(target);
    setFlightFrame(-1);
    setPaused(false);
    setArrived(motion.matches && !play);
  }, [arrived, catTo, index, manualPlay, previous, landscape, selectScenery]);

  // A new selection replaces the queued destination. Depart after the stop and Dexter's handoff.
  useEffect(() => {
    if (arrived && !crossing && !crossingNow.current && pending) {
      setPending(null);
      visit(pending.destination, pending.express);
    }
  }, [arrived, crossing, pending, visit]);

  const canStart = arrived && motion.matches && !manualPlay;
  const action = canStart ? "Play animated ride" : paused && !arrived ? "Resume ride" : "Pause ride";
  const last = index === stops.length - 1;
  const next = stops[(index + 1) % stops.length].name;
  const advanceLabel = pending ? "Departing soon" : !arrived ? "Skip to arrival" : last ? "Restart" : "Next stop";
  const advanceLegend = pending ? "Stand by" : !arrived ? "Skip ahead" : last ? "Restart" : "Depart";
  const routeNames = ["Welcome", ...stops.map(stop => stop.name)];
  const nextPosition = arrived ? (index + 2) % routeNames.length : routeTarget;
  const airportWelcomeRun = restart || previous === null ? welcomeRun : undefined;
  const animateTaxiway = landscape.scene === "airport" && airportWelcomeRun !== undefined;
  return (
    <main ref={root} data-shibuya-vehicle={shibuyaCar !== null || undefined}
      className={["ride", landscape.scene === "shibuya" && "shibuya",
      animateTaxiway && "airport-pass", arrived && "arrived", night && "night",
      !night && landscape.scene === "tokyo-neighborhood" && "tokyo-day"].filter(Boolean).join(" ")}>
      <link rel="preload" as="image" href={dexterAtlas} />
      <h1 className="sr">Diego Renzo Sariol – Software &amp; Machine Learning Engineer</h1>
      <div className="route-strip" role="navigation" aria-label="Train route">
        <div className="route-status" aria-hidden="true">
          <FaTrain />
          <span>
            <small>{arrived ? "At station" : "Next stop"}</small>
            <strong>{routeNames[routeTarget]}</strong>
          </span>
        </div>
        <div className="route" role="group" aria-label="Route map">
          <div className="route-stops">
            <span className="track" aria-hidden="true">
              <span style={{ left: arrived ? (index + 1) * 100 / stops.length + "%" : "var(--position)" }}>
                <FaTrain />
              </span>
            </span>
            {routeNames.map((name, position) => (
              <button key={name} onClick={() => visit(position - 1)}
                aria-current={arrived && position === index + 1 ? "location" : undefined}
                aria-description={arrived && position === nextPosition ? "Next stop" : undefined}
                className={position < routeTarget ? "passed" : position === routeTarget ? "target" : undefined}
                data-upcoming={position === nextPosition || undefined}
                title={position === 0 ? "Replay the welcome ride" : "Go to " + name}>
                <span className="route-name">
                  {arrived && position === nextPosition && <span className="route-next" aria-hidden="true">Next</span>}
                  {name}
                </span>
              </button>
            ))}
          </div>
          <span className="sr" aria-live="polite">{arrived ? "Arrived at " : "Next stop "}{routeNames[routeTarget]}</span>
        </div>
      </div>
      <div className="scene" data-scene={landscape.scene}>
        {layers.map((src, i) => (
          <div key={i} className={"strip layer-" + i} aria-hidden="true"
            style={{ width: layerWidths[i] + "%" }}>
            <img src={src} alt="" />
            {i === 1 && landscape.scene === "shibuya" && <>
              <div className="donkey-mart-sign" />
              <div className="shibuya-clean-street" />
              <ShibuyaBillboards paused={paused} />
              {night && !arrived && shibuyaCar && <ShibuyaCar color={shibuyaCar} />}
              <ShibuyaPedestrians paused={!ready || paused} arrived={arrived} walkSignal={walkSignal && !arrived}
                vehiclePass={shibuyaCar !== null} />
            </>}
            {i === 1 && landscape === fishingVillage && <VillageFish />}
            {i === 1 && animateTaxiway && <AirportTaxiway art={src} night={night} />}
          </div>
        ))}
        {previous !== null && !arrived &&
          <Platform key={previous === index ? "return" : stops[previous].name + "-platform"} paused={paused} night={night} stop={stops[previous]} arrived={false} departing />}
        <Platform key={stopInfo.name + "-platform"} paused={paused} night={night} stop={stopInfo} arrived={arrived}
          phase={platformPhase} frame={arrived ? undefined : flightFrame} airportWelcomeRun={airportWelcomeRun} />
        <div className="tunnel" aria-hidden="true">
          <img src={night ? nightEntrance : entrance} alt="" />
          <img src={night ? nightExit : exit} alt="" />
          <img src={interior} alt="" />
        </div>
        <div className="cabin">
          <img src={cabin} alt="Inside a Tokyo train with a wide window and sliding doors" />
          <div className="window-reflections" aria-hidden="true">
            <div className="billboard-reflection" />
            <div className="tunnel-reflection" />
          </div>
          <StrapRail />
          <div className="doors">
            <img className="left" src={left} alt="" />
            <img className="right" src={right} alt="" />
          </div>
          <div className="lcd">
            <img src={lcd} alt="" />
            <span>{routeNames[routeTarget].toUpperCase()}</span>
            <div className="lcd-display" aria-hidden="true">
              <div className="lcd-roll">
                <span>{(previous === null || (restart && !viaVillage) ? "Welcome" : stops[previous].name).toUpperCase()}</span>
                {Array.from({ length: lcdNextStopPanels }, (_, panel) => (
                  <span className="lcd-next" key={panel}>NEXT STOP:{" "}<b>{routeNames[routeTarget].toUpperCase()}</b></span>
                ))}
                <span>{routeNames[routeTarget].toUpperCase()}</span>
              </div>
            </div>
          </div>
          <div className="bench-items" aria-hidden="true">
            <Newspaper />
            <div className="ticket" />
            <div className="sandwich" />
          </div>
          <DexterTrip key={catTo} from={catFrom} to={catTo}
            onCrossing={trackCrossing} paused={!ready || (paused && !arrived)} />
        </div>
      </div>
      {compact && <MobileDetails key={routeTarget} stop={stopInfo} index={index} arrived={arrived} viaVillage={viaVillage} />}
      <nav aria-label="Ride controls">
        <div className="ride-identity">
          <strong>Diego Renzo Sariol</strong>
          <span>IT Senior Engineer</span>
        </div>
        <div className="ride-actions">
          <button className="play" aria-label={night ? "Switch to day" : "Switch to night"}
            aria-pressed={night} onClick={() => setNight(!night)}>
            {night ? <FiSun /> : <FiMoon />}<span className="control-label" aria-hidden="true">Lighting</span>
          </button>
          <ThemeMusic ref={sound} active={ready && !arrived && !paused} />
          <button className="play" disabled={arrived && !canStart} onClick={() => {
            if (canStart) {
              setManualPlay(true);
              visit(last ? -1 : index + 1, false, true);
            } else setPaused(!paused);
          }}
            title={action} aria-label={action}>
            {canStart || paused && !arrived ? <FiPlay /> : <FiPause />}<span className="control-label">{canStart ? "Play" : paused && !arrived ? "Resume" : "Pause"}</span>
          </button>
          <button className="advance" disabled={pending !== null} onClick={() => {
            if (pending) return;
            if (arrived) visit(last ? -1 : index + 1, false);
            else {
              setPaused(false);
              setArrived(true);
            }
          }}
            aria-label={arrived && !pending && !last ? "Depart for next stop" : advanceLabel}
            title={pending ? arrived ? "Waiting for Dexter to finish crossing" : "Route change queued for the next departure"
              : arrived ? last ? "Return to Welcome" : "Next stop: " + next : "Skip to arrival"}>
            <span className="advance-label">{advanceLabel}</span>
            <span className="control-label">{advanceLegend}</span>
            {pending ? <FiPause className="control-label" /> : !arrived ? <FiSkipForward /> : last ? <FiRotateCcw /> : <FiArrowRight />}
          </button>
        </div>
        <div className="ride-links">
          {compact ? <>
            <button className="play contact-toggle" popoverTarget="contact-links" aria-label="Contact Diego"><FiMoreHorizontal /></button>
            <div id="contact-links" popover="auto">{contacts}</div>
          </> : contacts}
          <a className="shortcut" href={resume} target="_blank" rel="noopener">Résumé <FiArrowUpRight /></a>
        </div>
      </nav>
    </main>
  );
}
