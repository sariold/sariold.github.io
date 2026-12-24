import { useLayoutEffect, useRef, useState } from "react";
import suitcase from "./assets/stations/carousel-suitcase.png";

const caseStyles = [
  { size: .34, finish: "brightness(1.15) sepia(1) saturate(1.7) hue-rotate(181deg)" }, // navy
  { size: .38, finish: "brightness(1.36) sepia(1) saturate(1.7) hue-rotate(45deg)" }, // olive
  { size: .43, finish: "brightness(1.41) sepia(1) saturate(2.2)" }, // ochre
  { size: .47, finish: "brightness(1.16) sepia(1) saturate(1.35) hue-rotate(265deg)" }, // plum
  { size: .51, finish: "brightness(1.25) sepia(1) saturate(1.85) hue-rotate(329deg)" }, // brick red
  { size: .56, finish: "brightness(1.31) saturate(1.65)" }, // slate teal
];
const viewWidth = 360;
const viewHeight = 192;
const cellWidth = 128;
const cellHeight = 96;
const depthScale = .52;
const slatTop = 80;
const slatBottom = 118;
const slatTileWidth = 32;

// The rear half returns behind the painted island. The far turn is beyond the frame.
const beltLoop = "M445 72H211C177 72 155 73 132 79C107 84 82 90 74 99C68 105 92 106 123 106H445C489 106 489 72 445 72Z";
const paintedBelt = "M28 104Q49 94 81 84L111 76Q133 82 360 80V118Q190 119 68 111Q37 109 28 104Z";
const island = "M111 75Q111 72 122 71H172V55Q172 52 179 52H360V192H111Z";

function packBags() {
  const available = [...caseStyles];
  return caseStyles.map((_, i) => ({
    ...available.splice(Math.floor(Math.random() * available.length), 1)[0],
    offset: (i + Math.random() * .16) / caseStyles.length,
    yaw: (Math.random() - .5) * .16,
  }));
}

function position(path: SVGPathElement, lap: number, distance: number) {
  const point = path.getPointAtLength(distance);
  const before = path.getPointAtLength((distance + lap - .5) % lap);
  const after = path.getPointAtLength((distance + .5) % lap);
  return { point, angle: Math.atan2((after.y - before.y) / depthScale, after.x - before.x) };
}

function paintedSlat(ctx: CanvasRenderingContext2D, art: HTMLImageElement) {
  const tile = document.createElement("canvas");
  tile.width = slatTileWidth;
  tile.height = slatBottom - slatTop;
  const sample = tile.getContext("2d");
  if (!sample) return null;
  const sx = art.naturalWidth / 1671;
  const sy = art.naturalHeight / 941;

  // Sample one complete painted slat, following its widening seam toward the viewer.
  for (let row = 0; row < tile.height; row++) {
    const left = 219.3;
    const right = 231.1 + .24 * row;
    sample.drawImage(art, (1311 + left) * sx, (459 + slatTop + row) * sy, (right - left) * sx, sy,
      0, row, slatTileWidth, 1);
  }
  return ctx.createPattern(tile, "repeat-x");
}

export default function Carousel({ running, art, night }: { running: boolean; art: string; night: boolean }) {
  const [bags] = useState(packBags);
  const canvas = useRef<HTMLCanvasElement>(null);
  const route = useRef<SVGPathElement>(null);
  const atlas = useRef<HTMLImageElement>(null);
  const backdrop = useRef<HTMLImageElement>(null);
  const travel = useRef(0);

  useLayoutEffect(() => {
    const context = canvas.current?.getContext("2d");
    const routePath = route.current;
    const image = atlas.current;
    const station = backdrop.current;
    if (!context || !routePath || !image || !station) return;
    const ctx = context;
    const path = routePath;
    const sprite = image;
    const beltArt = station;

    const blendCanvas = document.createElement("canvas");
    blendCanvas.width = cellWidth;
    blendCanvas.height = cellHeight;
    const blendContext = blendCanvas.getContext("2d");
    if (!blendContext) return;
    const mix = blendContext;

    const lap = path.getTotalLength();
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const belt = new Path2D(paintedBelt);
    const behindIsland = new Path2D(`M0 0H${viewWidth}V${viewHeight}H0Z${island}`);
    let slat: CanvasPattern | null = null;
    const rowTransform = new DOMMatrix();
    let frame: number;
    let last = 0;

    ctx.setTransform(2, 0, 0, 2, 0, 0);
    function drawBelt() {
      if (!slat) return;
      ctx.save();
      ctx.clip(belt);
      ctx.fillStyle = slat;
      for (let y = slatTop; y < slatBottom; y++) {
        const row = y - slatTop;
        const perspective = row / (slatBottom - slatTop);
        const pitch = 18 + 15 * perspective;
        const travelPhase = (travel.current / 28) % 1;
        rowTransform.a = pitch / slatTileWidth;
        rowTransform.e = 107 - 85 * perspective + travelPhase * pitch;
        rowTransform.f = slatTop;
        slat.setTransform(rowTransform);
        ctx.globalAlpha = .94 * Math.min(1, (row + 1) / 3, (slatBottom - y) / 3);
        ctx.fillRect(0, y, viewWidth, 1);
      }
      ctx.restore();
    }

    function drawSuitcase(bag: typeof bags[number], x: number, y: number, angle: number) {
      if (x > viewWidth + 28 || !sprite.complete || !sprite.naturalWidth) return;
      const depth = Math.min(1, Math.max(0, (y - 72) / 34));
      const size = bag.size * (.7 + depth * .3);
      const width = cellWidth * size;
      const height = cellHeight * size;
      const yaw = (angle + bag.yaw) / (Math.PI / 4) + 8;
      const cell = Math.floor(yaw);
      // Blend a narrow band between neighboring viewpoints without dimming the case.
      const blend = Math.min(1, Math.max(0, (yaw - cell - .38) / .24));

      ctx.save();
      if (y < 99) ctx.clip(behindIsland, "evenodd");
      ctx.save();
      ctx.clip(belt);
      ctx.beginPath();
      ctx.ellipse(x, y + 2, 36 * size, 3.2 * (.6 + .4 * depth), 0, 0, 2 * Math.PI);
      ctx.fillStyle = "#21181150";
      ctx.fill();
      ctx.restore();
      ctx.filter = night ? bag.finish + " brightness(.72) saturate(.88)" : bag.finish;

      const left = x - width / 2;
      const top = y - 62 * size;
      const sx = (n: number) => n % 4 * cellWidth;
      const sy = (n: number) => Math.floor(n % 8 / 4) * cellHeight;
      if (blend > 0 && blend < 1) {
        mix.clearRect(0, 0, cellWidth, cellHeight);
        mix.globalCompositeOperation = "lighter";
        mix.globalAlpha = 1 - blend;
        mix.drawImage(sprite, sx(cell), sy(cell), cellWidth, cellHeight, 0, 0, cellWidth, cellHeight);
        mix.globalAlpha = blend;
        mix.drawImage(sprite, sx(cell + 1), sy(cell + 1), cellWidth, cellHeight, 0, 0, cellWidth, cellHeight);
        ctx.drawImage(blendCanvas, left, top, width, height);
      } else {
        const view = cell + blend;
        ctx.drawImage(sprite, sx(view), sy(view), cellWidth, cellHeight, left, top, width, height);
      }
      ctx.restore();
    }
    function paint() {
      ctx.clearRect(0, 0, viewWidth, viewHeight);
      drawBelt();
      const moving = bags.map(bag => ({ bag, ...position(path, lap, (travel.current + bag.offset * lap) % lap) }));
      moving.sort((a, b) => a.point.y - b.point.y);
      moving.forEach(({ bag, point, angle }) => drawSuitcase(bag, point.x, point.y, angle));
    }
    function tick(now: number) {
      if (motion.matches) return;
      if (last) travel.current += Math.min(64, now - last) * .03;
      last = now;
      paint();
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      last = 0;
      if (running && !motion.matches) frame = requestAnimationFrame(tick);
    }
    function loadBelt() {
      slat = beltArt.complete && beltArt.naturalWidth ? paintedSlat(ctx, beltArt) : null;
      paint();
    }
    loadBelt();
    sync();
    station.addEventListener("load", loadBelt);
    sprite.addEventListener("load", paint);
    motion.addEventListener("change", sync);
    return () => {
      cancelAnimationFrame(frame);
      sprite.removeEventListener("load", paint);
      station.removeEventListener("load", loadBelt);
      motion.removeEventListener("change", sync);
    };
  }, [art, bags, night, running]);

  return (
    <div className="carousel" aria-hidden="true">
      <svg width="0" height="0" style={{ position: "absolute" }}><path ref={route} d={beltLoop} /></svg>
      <img ref={atlas} src={suitcase} alt="" hidden />
      <img ref={backdrop} src={art} alt="" hidden />
      <canvas ref={canvas} width={viewWidth * 2} height={viewHeight * 2} style={{ width: "100%", height: "100%" }} />
    </div>
  );
}
