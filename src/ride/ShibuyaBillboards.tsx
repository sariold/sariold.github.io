import { useLayoutEffect, useRef, useState } from "react";

const posters = [
  { name: "Mikan Pop", line: "Mandarin soda", art: "mikan" },
  { name: "Moon Ramen", line: "Hot till late", art: "ramen" },
  { name: "Donkey Mart", line: "Open all night", art: "donkey" },
  { name: "Kumo Coffee", line: "Slow roast", art: "coffee" },
  { name: "Metro Tapes", line: "New sounds", art: "tapes" },
  { name: "Paper Crane", line: "Print & design", art: "crane" },
] as const;

type Point = readonly [number, number];

function shuffledPosters() {
  const shuffled = [...posters];
  for (let index = shuffled.length - 1; index > 0; index--) {
    const swap = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swap]] = [shuffled[swap], shuffled[index]];
  }
  return shuffled;
}

// The faces were traced on the registered 650 × 433 middle-layer preview.
const screens = [
  { corners: [[110, 127], [149, 138], [149, 178], [110, 170]] },
  {
    corners: [[109, 195], [147, 201], [146, 226], [108, 221]],
    // Preserve the foliage that was painted in front of the lower screen.
    visible: [[107, 194], [149, 199], [149, 227], [131, 225], [128, 221],
      [128, 217], [123, 217], [121, 214], [116, 212], [113, 216], [107, 216]],
  },
] as const;

function fitScreen(element: HTMLElement, corners: readonly Point[], layerWidth: number, layerHeight: number) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = corners.map(([x, y]) => [x * layerWidth / 650, y * layerHeight / 433]);
  const width = x1 - x0;
  const height = y3 - y0;
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  const determinant = dx1 * dy2 - dx2 * dy1;
  const px = (dx3 * dy2 - dx2 * dy3) / determinant;
  const py = (dx1 * dy3 - dx3 * dy1) / determinant;
  // Map all four corners so the artwork and text taper together with the façade.
  element.style.width = width + "px";
  element.style.height = height + "px";
  element.style.transform = `matrix3d(
    ${(x1 * (1 + px) - x0) / width}, ${(y1 * (1 + px) - y0) / width}, 0, ${px / width},
    ${(x3 * (1 + py) - x0) / height}, ${(y3 * (1 + py) - y0) / height}, 0, ${py / height},
    0, 0, 1, 0, ${x0}, ${y0}, 0, 1)`;
}

export default function ShibuyaBillboards({ paused }: { paused: boolean }) {
  const [rotation] = useState(shuffledPosters);
  const layer = useRef<HTMLDivElement>(null);
  const faces = useRef<(HTMLDivElement | null)[]>([]);
  const postersPerScreen = rotation.length / screens.length;
  useLayoutEffect(() => {
    const element = layer.current!;
    const align = (width: number, height: number) => {
      if (!width || !height) return;
      screens.forEach(({ corners }, index) => fitScreen(faces.current[index]!, corners, width, height));
    };
    align(element.clientWidth, element.clientHeight);
    const observer = new ResizeObserver(([{ contentRect }]) => align(contentRect.width, contentRect.height));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={layer} className="shibuya-billboards" data-paused={paused} aria-hidden="true">
      {screens.map((screen, index) => (
        <div className="shibuya-screen-mask" key={index}
          style={"visible" in screen ? { clipPath: `polygon(${screen.visible.map(([x, y]) => `${x / 6.5}% ${y / 4.33}%`).join(",")})` } : undefined}>
          <div className="shibuya-screen" ref={element => { faces.current[index] = element; }}>
            {rotation.slice(index * postersPerScreen, (index + 1) * postersPerScreen).map(poster => (
              <div className="shibuya-poster" data-art={poster.art} key={poster.art}>
                <span className="shibuya-creative">
                  <strong>{poster.name}</strong>
                  <small>{poster.line}</small>
                </span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
