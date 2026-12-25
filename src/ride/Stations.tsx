import { FiArrowUpRight, FiGithub } from "react-icons/fi";
import airportNight from "./assets/stations/airport-night.png";
import airport from "./assets/stations/airport-platform.png";
import infoNight from "./assets/stations/info-center-night.png";
import info from "./assets/stations/info-center-platform.png";
import libraryNight from "./assets/stations/research-library-night.png";
import library from "./assets/stations/research-library-platform.png";
import githubNight from "./assets/stations/github-night.png";
import github from "./assets/stations/github-platform.png";
import FlightBoard from "./FlightBoard";
import Carousel from "./Carousel";
import AirportPlane from "./AirportPlane";
import SkillsMap from "./SkillsMap";
import Bookshelf from "./Bookshelf";

export const resume = "https://drive.google.com/file/d/18XzirHxdL4-H644lQ-cP0jl09CqfyKzE/view?usp=sharing";
export const stops = [
  { name: "Airport", art: airport, nightArt: airportNight, scene: "airport" },
  { name: "Info Center", art: info, nightArt: infoNight, scene: "tokyo-neighborhood" },
  { name: "Library", art: library, nightArt: libraryNight, scene: "temple" },
  { name: "GitHub", art: github, nightArt: githubNight, scene: "shibuya" },
] as const;
export type Stop = typeof stops[number];
export type PlatformPhase = "hidden" | "approach" | "stopped";

const scenery = import.meta.glob<string>(
  "./assets/parallax/{airport,tokyo-neighborhood,temple,shibuya,fishing-village}/*.{png,webp}",
  { eager: true, import: "default" }
);
export const fishingVillage = { scene: "fishing-village" } as const;
export function layersFor(landscape: Stop | typeof fishingVillage, night: boolean) {
  const prefix = "./assets/parallax/" + landscape.scene + "/" + (night ? "night-" : "day-");
  return Object.keys(scenery).filter(path => path.startsWith(prefix)).sort().map(path => scenery[path]);
}

function Display({ name, frame }: { name: Stop["name"]; frame?: number }) {
  switch (name) {
    case "Airport":
      return <FlightBoard frame={frame} />;
    case "Info Center":
      return <SkillsMap />;
    case "Library":
      return <Bookshelf />;
    case "GitHub":
      return <section className="station-board projects">
        <small>PROJECTS</small>
        <h2><FiGithub /> sariold</h2>
        <footer>
          <a href="https://github.com/sariold" target="_blank" rel="noopener">View GitHub <FiArrowUpRight /></a>
        </footer>
      </section>;
  }
}

export function Platform({ stop, arrived, night, frame, paused, departing = false, phase = "hidden", airportWelcomeRun }: {
  stop: Stop; arrived: boolean; night: boolean; paused: boolean; frame?: number; departing?: boolean; phase?: PlatformPhase; airportWelcomeRun?: number;
}) {
  const art = night ? stop.nightArt : stop.art;
  const githubVisible = stop.name === "GitHub" && !departing && phase !== "hidden";
  return (
    <div className={departing ? "station departing" : "station destination"} inert={!arrived && !githubVisible}
      data-platform-phase={arrived ? "stopped" : phase} data-paused={paused}>
      <div className="window-view">
        <div className="station-art" data-station={stop.name}>
          <picture>
            <img src={art} alt="" />
          </picture>
          <Display name={stop.name} frame={frame} />
        </div>
      </div>
      <img className="gate-view" src={art} alt="" />
      {stop.name === "Airport" &&
        <AirportPlane key={airportWelcomeRun} art={art} night={night}
          animate={airportWelcomeRun !== undefined} running={arrived && airportWelcomeRun !== undefined} />}
      {stop.name === "Airport" && <Carousel art={art} night={night} running={!paused || arrived} />}
      {/* Dim the painted indicators in place so their geometry stays native. */}
      <svg className="gate-signals" viewBox={`0 0 ${stop.name === "Airport" || stop.name === "Info Center" ? 1671 : 1672} 941`}
        preserveAspectRatio="none" aria-hidden="true">
        {(stop.name === "GitHub" ? [1228, 1481] : [1235, 1487]).map(x => (
          <rect key={x} x={x - 16} y={stop.name === "GitHub" ? 634 : 629}
            width="32" height="28" rx="4" fill="#10170f" />
        ))}
      </svg>
    </div>
  );
}
