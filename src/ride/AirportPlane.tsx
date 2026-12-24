import { useId } from "react";

// The two halves of the nose sit behind a fixed window mullion and jet bridge.
const planeOutline = "M722 235Q724 228 732 225Q737 220 747 219V248H723Q720 244 722 235ZM752 219H768L765 223L767 236L770 238L767 244L752 246Z";
const gateHead = "M766 218L777 217V237H768L766 233Z";

export default function AirportPlane({ art, night, animate, running }: {
  art: string; night: boolean; animate: boolean; running: boolean;
}) {
  const id = useId();
  const nose = id + "-nose";
  const clean = id + "-clean";
  const glass = id + "-glass";
  const fuselage = id + "-fuselage";
  const bridgeTrack = id + "-bridge-track";
  const coupling = id + "-coupling";
  const sleeve = id + "-sleeve";
  const door = id + "-door";
  const doorPaint = id + "-door-paint";
  const dockedDoor = id + "-docked-door";
  return (
    <svg className="airport-plane" data-animate={animate} data-running={running} viewBox="0 0 850 478" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <clipPath id={nose}><path d={planeOutline} /></clipPath>
        <clipPath id={dockedDoor}><rect x="763.4" y="219" width="4.4" height="19" /></clipPath>
        <clipPath id={bridgeTrack}><rect x="764" y="215" width="13.6" height="24" /></clipPath>
        <mask id={clean} maskUnits="userSpaceOnUse" x="718" y="213" width="61" height="39">
          <path d={planeOutline} fill="white" stroke="white" strokeWidth="3" />
          <path d={gateHead} fill="white" />
        </mask>
        <clipPath id={glass}>
          <rect x="718" y="193" width="29" height="55" />
          <rect x="752" y="193" width="25" height="53" />
        </clipPath>
        <linearGradient id={fuselage} x2="0" y2="1" gradientUnits="objectBoundingBox">
          <stop offset="0" stopColor={night ? "#d2a16e" : "#f4ead8"} />
          <stop offset=".55" stopColor={night ? "#77736e" : "#d9cbbb"} />
          <stop offset="1" stopColor={night ? "#394052" : "#a0a5aa"} />
        </linearGradient>
        <linearGradient id={doorPaint} x2="0" y2="1">
          <stop stopColor={night ? "#c8a377" : "#f2e9d7"} />
          <stop offset="1" stopColor={night ? "#666977" : "#c1bcb3"} />
        </linearGradient>
        <g id={door}>
          <rect x="763.8" y="220.5" width="5.7" height="16" rx="1"
            fill={`url(#${doorPaint})`} stroke={night ? "#796858" : "#9a9288"} strokeWidth=".48" />
          <rect x="765.2" y="224.8" width="1.3" height="3.2" rx=".5" fill={night ? "#3e414e" : "#6e7b8a"} />
        </g>
        <g id={sleeve}>
          <path d="M770 220L778 218.1V236.6L770 236Z" fill={night ? "#4b4245" : "#777c87"} />
          <path d="M770 220L778 218.1M770 236L778 236.6" fill="none"
            stroke={night ? "#8b7161" : "#9c9b9c"} strokeWidth=".65" />
        </g>
        <g id={coupling}>
          <path d="M767.1 221.1L772.8 219.2V236.2L767.1 236Z" fill={night ? "#514b50" : "#777b83"} />
          <path d="M767.1 221.1L768.6 221.1V236H767.1Z" fill={night ? "#272833" : "#505763"} />
          <path d="M768.6 221.1L772.8 219.2M768.6 236H772.8" fill="none"
            stroke={night ? "#a3826d" : "#b0aca7"} strokeWidth=".57" />
        </g>
      </defs>
      {animate && <g className="airport-plane-approach">
        <g clipPath={`url(#${glass})`}>
          <g mask={`url(#${clean})`}>
            {/* Sample the clear apron between the painted mullions while the nose is in transit. */}
            <image href={art} width="850" height="478" transform="translate(-658 0) scale(2 1)" />
          </g>
          <g className="airport-plane-flight">
            <path d="M746.5 219H752.5V246L746.5 248Z" fill={`url(#${fuselage})`} />
            <image href={art} width="850" height="478" clipPath={`url(#${nose})`} />
            <use href={`#${door}`} />
          </g>
        </g>
        <g clipPath={`url(#${bridgeTrack})`}>
          <use className="airport-plane-sleeve" href={`#${sleeve}`} />
          <use className="airport-plane-bridge" href={`#${coupling}`} />
        </g>
      </g>}
      <g className="airport-plane-docked">
        <use href={`#${door}`} clipPath={`url(#${dockedDoor})`} />
        <use href={`#${sleeve}`} />
        <use href={`#${coupling}`} />
      </g>
    </svg>
  );
}
