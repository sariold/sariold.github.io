import { useId } from "react";

// The middle layer already contains the painted fuselage, tail, engine and wheels.
// Its parked jet's nose is behind a bridge, so complete that end for the taxiway.
const airframe = "M250 207Q256 203 268 203L357 202L379 176L385 175L380 204L388 207L388 212L374 216L353 219L319 221L314 225L317 230L316 235L312 235L308 231L302 232L297 224L287 224L283 229L275 230L273 224L256 223L254 231L251 234L247 233L247 230L250 225Z";
// Keep the edge and stairs of the painted boarding bridge out of the moving cutout.
const taxiAirframe = "M260 204Q264 203 268 203L357 202L379 176L385 175L380 204L388 207L388 212L374 216L353 219L319 221L314 225L317 230L316 235L312 235L308 231L302 232L297 224L287 224L283 229L275 230L273 224L260 223Z";
const berthShadow = "M249 230Q277 227 310 229L348 230L374 226L382 230L369 234L390 238L368 240L341 236L313 240L287 237L254 238Z";
const bridgeHead = "M234 201L247 202L251 205V223L247 226L234 224Z";
const bridgeBase = "M218 200L237 201V224L242 224V234H218Z";

export default function AirportTaxiway({ art, night }: { art: string; night: boolean }) {
  const id = useId();
  const body = id + "-body";
  const nose = id + "-nose";
  const berth = id + "-berth";
  const bridge = id + "-bridge";
  const bridgeTrack = id + "-bridge-track";
  const sleeve = id + "-sleeve-finish";
  const base = id + "-base";
  return (
    <svg className="airport-taxiway" viewBox="0 0 650 366" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <clipPath id={body}><path d={taxiAirframe} /></clipPath>
        <clipPath id={bridge}><path d={bridgeHead} /></clipPath>
        <clipPath id={bridgeTrack}><rect x="233" y="199" width="35" height="29" /></clipPath>
        <clipPath id={base}><path d={bridgeBase} /></clipPath>
        <mask id={berth} maskUnits="userSpaceOnUse" x="232" y="171" width="162" height="72">
          <path d={airframe + berthShadow + bridgeHead} fill="white" stroke="white" strokeWidth="4" />
        </mask>
        <linearGradient id={nose} x2="0" y2="1">
          <stop stopColor={night ? "#d8b885" : "#f7eedb"} />
          <stop offset=".56" stopColor={night ? "#b99a79" : "#e3d6bf"} />
          <stop offset=".63" stopColor={night ? "#47516a" : "#6680a1"} />
          <stop offset="1" stopColor={night ? "#353a48" : "#9c9d96"} />
        </linearGradient>
        <linearGradient id={sleeve} x2="0" y2="1">
          <stop stopColor={night ? "#af967b" : "#d4cbbc"} />
          <stop offset=".16" stopColor={night ? "#91806d" : "#bfb7a8"} />
          <stop offset=".78" stopColor={night ? "#716254" : "#a49b8b"} />
          <stop offset="1" stopColor={night ? "#3b3738" : "#68665f"} />
        </linearGradient>
      </defs>
      <g mask={"url(#" + berth + ")"}>
        <image href={art} width="650" height="366" transform="translate(-245 0)" />
      </g>
      <g className="airport-taxiway-jet">
        <ellipse cx="306" cy="235" rx="74" ry="3.4" fill={night ? "#15151a" : "#56554c"} opacity=".43" />
        <path d="M263 203.6c-15 0-20 3.6-27 9.3l-3 2.4q-1 2 2 3.5l12 3.3 16 1Z" fill={`url(#${nose})`} />
        <image href={art} width="650" height="366" clipPath={`url(#${body})`} />
        <path d="m239 211 4.5-3 5-.4-.7 3.2Z" fill={night ? "#514f57" : "#657788"} />
        <rect x="265" y="205" width="4" height="17" rx="1.2" fill="none"
          stroke={night ? "#795c47" : "#8c8c80"} strokeWidth=".7" />
        <path d="M255 223v8" stroke={night ? "#928477" : "#7d8384"} strokeWidth="1.3" />
        <ellipse cx="255" cy="232" rx="2.2" ry="2.6" fill={night ? "#25262b" : "#424648"} />
        <circle cx="380" cy="177" r="1" fill={night ? "#ffe5ab" : "#eee2ce"} />
      </g>
      <g clipPath={`url(#${bridgeTrack})`}>
        {/* The sleeve is anchored inside the fixed tunnel while the cab moves with its outer end. */}
        <g className="airport-taxiway-sleeve">
          <path d="M233 201.7L255 202.7V224.5L233 223.8Z" fill={`url(#${sleeve})`} />
          <path d="M233 202.4L255 203.4M233 221.6L255 222.3" fill="none"
            stroke={night ? "#b19c83" : "#c9c1b2"} strokeWidth=".7" />
          <path d="M234.5 204V221.5M252.5 204.4V222.2" fill="none"
            stroke={night ? "#61554c" : "#8e8578"} strokeWidth=".65" />
          <path d="M234 224L255 224.7" stroke={night ? "#433b36" : "#777166"} strokeWidth="1.1" />
        </g>
      </g>
      <image href={art} width="650" height="366" clipPath={`url(#${base})`} />
      <g className="airport-taxiway-bridge">
        <image href={art} width="650" height="366" clipPath={`url(#${bridge})`} />
        <path d="M249.5 205.6L251 206.5V222L249.5 223.3Z" fill={night ? "#392e29" : "#565954"} />
      </g>
    </svg>
  );
}
