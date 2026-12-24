import { useId } from "react";
import paper from "./assets/train/folded-newspaper.png";

// Neutral gray leaves the paper still. The green gradient draws the loose tip upward.
const cornerMap = "data:image/svg+xml," + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 698 539">' +
  '<defs><radialGradient id="corner"><stop stop-color="#80ff80"/>' +
  '<stop offset="1" stop-color="#808080"/></radialGradient></defs>' +
  '<rect width="698" height="539" fill="#808080"/>' +
  '<ellipse cx="643" cy="28" rx="194" ry="152" fill="url(#corner)"/></svg>'
);

export default function Newspaper() {
  const bend = useId();

  return (
    <div className="newspaper">
      <svg className="newspaper-art" viewBox="0 0 698 539" preserveAspectRatio="none">
        <defs>
          <filter id={bend} filterUnits="userSpaceOnUse" x="-10" y="-60" width="718" height="609" colorInterpolationFilters="sRGB">
            <feImage href={cornerMap} x="0" y="0" width="698" height="539" result="bend" />
            <feDisplacementMap data-paper-bend="" in="SourceGraphic" in2="bend" scale="0"
              xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
        <image href={paper} width="698" height="539" filter={`url(#${bend})`} />
      </svg>
    </div>
  );
}
