import { useRef } from "react";
import { FiArrowUpRight, FiBookOpen, FiGithub, FiMap, FiMaximize2, FiX } from "react-icons/fi";
import { FaPlane, FaTrain } from "react-icons/fa";
import { researchPapers } from "./Bookshelf";
import FlightBoard from "./FlightBoard";
import SkillsMap, { skillNames } from "./SkillsMap";
import type { Stop } from "./Stations";

const titles = {
  Airport: "Flight board",
  "Info Center": "Skills map",
  Library: "Research papers",
  GitHub: "View GitHub",
};

const stamps = {
  Airport: FaPlane,
  "Info Center": FiMap,
  Library: FiBookOpen,
  GitHub: FiGithub,
};

function StationStamp({ name }: { name: Stop["name"] | "Welcome" }) {
  const Icon = name === "Welcome" ? FaTrain : stamps[name];
  return (
    <svg className="station-stamp" viewBox="0 0 120 120" aria-hidden="true">
      <g fill="none" stroke="currentColor">
        <circle cx="60" cy="60" r="56" strokeWidth="3" />
        <circle cx="60" cy="60" r="51" />
        <path d="M18 60h11m62 0h11" strokeWidth="2" />
      </g>
      <text x="60" y="33" textAnchor="middle" fill="currentColor">EXPRESS</text>
      <Icon x="38" y="38" width="44" height="44" size="44" transform={name === "Airport" ? "rotate(-24 60 60)" : undefined} />
      <text x="60" y="97" textAnchor="middle" fill="currentColor">★ ★ ★</text>
    </svg>
  );
}

const descriptions = {
  Airport: <>Diego Renzo Sariol<br />IT Senior Engineer</>,
  "Info Center": "Explore my technical skills",
  Library: "Five research papers",
  GitHub: "Projects by @sariold",
};

export default function MobileDetails({ stop, index, arrived, viaVillage }: { stop: Stop; index: number; arrived: boolean; viaVillage: boolean }) {
  const panel = useRef<HTMLDialogElement>(null);
  const title = titles[stop.name];
  const name = viaVillage ? "Welcome" : stop.name;
  const open = () => panel.current?.showModal();
  return <>
    <section className="ride-ticket">
      <div className="ticket-main">
        <small><FaTrain /> {arrived ? "Now at" : "Next stop"}</small>
        <strong className={stop.name === "Info Center" ? "long-name" : undefined}>{name}</strong>
        <span>{viaVillage ? "Via Fishing Village" : descriptions[stop.name]}</span>
      </div>
      <StationStamp name={name} />
      <div className="ticket-stub" aria-hidden="true"><small>STOP</small><b>0{viaVillage ? 0 : index + 1}</b></div>
      {stop.name === "GitHub"
        ? <a href="https://github.com/sariold" target="_blank" rel="noopener">{title} <FiArrowUpRight /></a>
        : <button aria-haspopup="dialog" onClick={open}>{title} <FiMaximize2 /></button>}
    </section>
    {arrived && stop.name !== "GitHub" &&
      <button className="station-action" aria-label={title} aria-haspopup="dialog" onClick={open} />}
    <dialog ref={panel} className="station-detail" aria-label={title}
      onClick={event => { if (event.target === event.currentTarget) panel.current?.close(); }}>
      <header>
        <strong>{title}</strong>
        <button aria-label="Close" onClick={() => panel.current?.close()}><FiX /></button>
      </header>
      {stop.name === "Airport" && <FlightBoard />}
      {stop.name === "Info Center" && <>
        <SkillsMap />
        <ul>{skillNames.map(name => <li key={name}>{name}</li>)}</ul>
      </>}
      {stop.name === "Library" && researchPapers.map(({ title, slug, cover }) =>
        <a key={slug} href={import.meta.env.BASE_URL + slug + ".pdf"} target="_blank" rel="noopener">
          <img src={cover} alt="" />{title}<small>PDF ↗</small>
        </a>
      )}
    </dialog>
  </>;
}
