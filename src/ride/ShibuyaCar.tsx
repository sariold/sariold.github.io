import ivory from "./assets/parallax/shibuya-ivory-turn-atlas.png";
import teal from "./assets/parallax/shibuya-teal-turn-atlas.png";
import copper from "./assets/parallax/shibuya-copper-turn-atlas.png";
import "./shibuya-car.css";

const sideArt = { ivory, teal, copper };
const paintColors = {
  ivory: { hue: 34, saturation: 23, light: 47 },
  teal: { hue: 193, saturation: 23, light: 23 },
  copper: { hue: 16, saturation: 55, light: 36 },
};

export const shibuyaCarColors = ["ivory", "teal", "copper"] as const;
export type ShibuyaCarColor = typeof shibuyaCarColors[number];

type Point = readonly [x: number, depth: number, height: number];
type Texture = { corners: readonly [Point, Point, Point]; top: number; height: number };
type Face = { points: Point[]; color: string; texture?: Texture; reflection?: string };

const wheelPositions = [-1.43, 1.37];
const glass = "#202737";
const tire = "#242126";

function carBody(color: ShibuyaCarColor): Face[] {
  const paint = paintColors[color];
  const shade = (amount: number) => `hsl(${paint.hue} ${paint.saturation}% ${paint.light + amount}%)`;
  const faces: Face[] = [];
  const add = (color: string, ...points: Point[]) => faces.push({ points, color });
  const reflective = (amount: number, ...points: Point[]) => {
    faces.push({ points, color: shade(amount), reflection: shade(amount + 15) });
  };
  const roofLine = { ivory: 11, teal: 19, copper: 15 }[color];

  for (const side of [-1, 1]) {
    const outer = side * .86;
    const belt = side * .79;
    const roof = side * .58;
    // The wheel openings belong to the body so the tires can turn inside them.
    const lower: Point[] = [[-2.18, outer, .38]];
    for (const axle of wheelPositions) {
      for (let i = 0; i <= 8; i++) {
        const angle = Math.PI * (1 - i / 8);
        lower.push([axle + .41 * Math.cos(angle), outer, .36 + .41 * Math.sin(angle)]);
      }
    }
    lower.push([2.16, outer, .38]);
    faces.push({ color: shade(-5), points: [...lower, [2.23, outer, .65], [1.31, outer, .85], [-.94, outer, .89], [-2.18, outer, .76]],
      texture: { corners: [[-2.2, outer, .89], [2.27, outer, .89], [-2.2, outer, .36]], top: 36, height: 30 } });
    add(shade(9), [-2.18, belt, .79], [-.94, belt, .93], [1.28, belt, .89], [2.25, belt, .71],
      [2.23, outer, .65], [1.31, outer, .85], [-.94, outer, .89], [-2.18, outer, .76]);
    faces.push({ color: glass, points: [[-1.72, belt, .83], [-.94, roof, 1.42], [.48, roof, 1.42], [1.28, belt, .89], [-.94, belt, .91]],
      texture: { corners: [[-2.2, roof, 1.42], [2.27, roof, 1.42], [-2.2, belt, .89]], top: roofLine, height: 36 - roofLine } });
    add(shade(-17), [-1.0, outer, .765], [1.06, outer, .759], [1.05, outer, .731], [-1.0, outer, .738]);
    add(shade(17), [-.12, outer, .814], [.12, outer, .816], [.12, outer, .794], [-.12, outer, .794]);
  }
  reflective(5, [-.94, -.58, 1.42], [.48, -.58, 1.42], [.48, .58, 1.42], [-.94, .58, 1.42]);
  add(glass, [.50, -.55, 1.39], [1.18, -.73, .91], [1.18, .73, .91], [.50, .55, 1.39]);
  add("#41495a", [.61, -.52, 1.34], [.90, -.64, 1.13], [.89, .65, 1.13], [.61, .55, 1.34]);
  add(glass, [-1.69, -.73, .86], [-.98, -.55, 1.38], [-.98, .55, 1.38], [-1.69, .73, .86]);
  reflective(3, [1.28, -.79, .89], [2.25, -.79, .71], [2.25, .79, .71], [1.28, .79, .89]);
  reflective(2, [-2.18, -.79, .79], [-1.72, -.79, .83], [-1.72, .79, .83], [-2.18, .79, .79]);
  add("#3b3034", [2.24, -.81, .37], [2.24, .81, .37], [2.25, .81, .71], [2.25, -.81, .71]);
  add(shade(1), [-2.18, -.81, .37], [-2.18, .81, .37], [-2.18, .81, .76], [-2.18, -.81, .76]);
  for (const s of [-1, 1]) {
    add("#ffe3a0", [2.26, s * .47, .59], [2.26, s * .78, .59], [2.26, s * .78, .69], [2.26, s * .47, .69]);
    add("#eb5945", [-2.19, s * .45, .58], [-2.19, s * .78, .58], [-2.19, s * .78, .71], [-2.19, s * .45, .71]);
  }
  return faces;
}

const bodies = { ivory: carBody("ivory"), teal: carBody("teal"), copper: carBody("copper") };

function wheels(spin: number, steer: number): Face[] {
  const faces: Face[] = [];
  for (const axle of wheelPositions) {
    const angle = axle > 0 ? steer : 0;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    for (const side of [-1, 1]) {
      const hub = side * .78;
      const wheel = (a: number, r: number, offset: number): Point => {
        const x = r * Math.cos(a);
        const y = side * offset;
        return [axle + x * cos - y * sin, hub + x * sin + y * cos, .35 + r * Math.sin(a)];
      };
      const circle = (radius: number, offset: number) => Array.from({ length: 16 }, (_, i) => wheel(i * Math.PI / 8, radius, offset));
      const front = circle(.35, .12);
      const back = circle(.35, -.1);
      for (let i = 0; i < front.length; i++) {
        const next = (i + 1) % front.length;
        faces.push({ points: [front[i], front[next], back[next], back[i]], color: i < 8 ? "#363239" : tire });
      }
      faces.push({ points: front, color: tire }, { points: circle(.25, .128), color: "#a48d68" },
        { points: circle(.20, .132), color: "#423a36" });
      for (let i = 0; i < 5; i++) {
        const a = spin + i * Math.PI * .4;
        faces.push({ points: [wheel(a - .15, .045, .135), wheel(a - .10, .193, .135),
          wheel(a + .12, .193, .135), wheel(a + .33, .045, .135)], color: "#b8a382" });
      }
      faces.push({ points: circle(.058, .14), color: "#b8a382" });
    }
  }
  return faces;
}

export function paintShibuyaCar(canvas: HTMLCanvasElement, art: HTMLImageElement, color: ShibuyaCarColor, yaw: number, spin: number, steer: number) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  const roofHeight = { ivory: 1, teal: .88, copper: .95 }[color];
  const project = ([x, y, z]: Point) => {
    const toward = x * sin + y * cos;
    const height = z > .88 ? .88 + (z - .88) * roofHeight : z;
    return { x: 128 + (x * cos - y * sin) * 47, y: 104 + (toward * .42 - height * .91) * 47, depth: toward + .43 * height };
  };

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const faces = [...bodies[color], ...wheels(spin, steer)].map(({ points, color, texture, reflection }) => {
    const projected = points.map(project);
    return { projected, color, texture, reflection, depth: projected.reduce((sum, p) => sum + p.depth, 0) / projected.length };
  }).sort((a, b) => a.depth - b.depth);

  ctx.save();
  ctx.translate(128, 105);
  ctx.rotate(Math.atan2(.42 * sin, cos));
  ctx.scale(1, .27);
  const shadow = ctx.createRadialGradient(0, 0, 24, 0, 0, 108);
  shadow.addColorStop(0, "#110e19bf");
  shadow.addColorStop(1, "#110e1900");
  ctx.fillStyle = shadow;
  ctx.fillRect(-109, -109, 218, 218);
  ctx.restore();

  for (const { projected, color, texture, reflection } of faces) {
    ctx.beginPath();
    ctx.moveTo(projected[0].x, projected[0].y);
    for (const p of projected.slice(1)) ctx.lineTo(p.x, p.y);
    ctx.closePath();
    ctx.fillStyle = color;
    if (reflection) {
      const first = projected[0];
      const opposite = projected[2];
      const gloss = ctx.createLinearGradient(first.x, first.y, opposite.x, opposite.y);
      gloss.addColorStop(0, color);
      gloss.addColorStop(.4, reflection);
      gloss.addColorStop(.62, color);
      gloss.addColorStop(1, color);
      ctx.fillStyle = gloss;
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = .65;
    ctx.fill();
    ctx.stroke();
    if (texture && art.complete && art.naturalWidth) {
      const [tl, tr, bl] = texture.corners.map(project);
      ctx.save();
      ctx.clip();
      ctx.transform(tr.x - tl.x, tr.y - tl.y, bl.x - tl.x, bl.y - tl.y, tl.x, tl.y);
      // Cel 18 is the clean side-on view. Use its paint and glass as textures on the rigid body.
      ctx.drawImage(art, 384, 160 + texture.top, 192, texture.height, 0, 0, 1, 1);
      ctx.restore();
    }
  }
}

export default function ShibuyaCar({ color }: { color: ShibuyaCarColor }) {
  return (
    <div className="shibuya-car-scene" aria-hidden="true">
      <div className="shibuya-car-haze" />
      <canvas className="shibuya-car" data-color={color} width={256} height={144} />
      <img className="shibuya-car-texture" src={sideArt[color]} alt="" />
    </div>
  );
}
