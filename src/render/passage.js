/**
 * @file From one level to the next in Burrow: the earth of the hill closes round a hole, as
 * if the eye goes down a tunnel, and opens again on the new hill. The engine keeps the
 * timing (`pips-engine/feel/passage.js`); this is only the picture.
 */
import { glide } from 'pips-engine/feel/ease.js';
import { seeded } from 'pips-engine/world/random.js';

const COVER = 0.36;
const LEAVE = 0.44;

/** Canvas pixels per CSS pixel of the earth that is drawn once. */
const SHARP = 1.5;

/** The earth as it was drawn last, for the screen it was drawn for. @type {HTMLCanvasElement | undefined} */
let earth;

/** A wall of earth with stones in it and roots from the top. */
function earthFor(/** @type {Document} */ doc, /** @type {number} */ width, /** @type {number} */ height) {
  const w = Math.round(width * SHARP);
  const h = Math.round(height * SHARP);
  if (earth && earth.width === w && earth.height === h) return earth;
  earth ??= doc.createElement('canvas');
  earth.width = w;
  earth.height = h;
  const g = /** @type {CanvasRenderingContext2D} */ (earth.getContext('2d'));
  g.setTransform(SHARP, 0, 0, SHARP, 0, 0);
  g.fillStyle = '#7a5230';
  // A pixel wider and higher: a screen of an odd size would leave its last column half bare.
  g.fillRect(0, 0, width + 1, height + 1);
  const chance = seeded(5);
  const colours = ['#8f6238', '#6a4527', '#a9794b', '#5b3b22'];
  const stones = Math.round((90 * width * height) / 250_000);
  for (let i = 0; i < stones; i++) {
    const x = chance() * width;
    const y = chance() * height;
    const r = 3 + chance() * chance() * 16;
    g.fillStyle = colours[Math.floor(chance() * colours.length)];
    g.beginPath();
    g.ellipse(x, y, r, r * 0.65, chance() * 3, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = '#c59a6a';
  g.lineCap = 'round';
  const roots = Math.round(width / 40);
  for (let i = 0; i < roots; i++) {
    let x = chance() * width;
    let y = -10 + (i % 3) * 30;
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(x, -10);
    for (let k = 0; k < 4; k++) {
      const nx = x + (chance() - 0.5) * 60;
      const ny = y + 30 + chance() * 40;
      g.quadraticCurveTo(x + (chance() - 0.5) * 50, (y + ny) / 2, nx, ny);
      x = nx;
      y = ny;
    }
    g.stroke();
  }
  return earth;
}

/** How far the edge of the hole is from its middle at an angle: never a clean circle. */
const bumpy = (/** @type {number} */ radius, /** @type {number} */ a) => radius * (1 + 0.035 * Math.sin(a * 5) + 0.025 * Math.sin(a * 11 + 1));

/** @type {import('pips-engine/feel/passage.js').Look} */
export const LOOK = {
  cover: COVER,
  leave: LEAVE,
  colour: '#7a5230',
  scene(ctx, width, height) {
    const art = earthFor(/** @type {Document} */ (ctx.canvas.ownerDocument), width, height);
    const cx = width / 2;
    const cy = height * 0.52;
    const most = Math.hypot(cx, cy) * 1.08;
    /** Adds the edge of a hole to a path. */
    const rim = (/** @type {Path2D} */ path, /** @type {number} */ radius) => {
      for (let i = 0; i <= 72; i++) {
        const a = (i / 72) * Math.PI * 2;
        const x = cx + Math.cos(a) * bumpy(radius, a);
        const y = cy + Math.sin(a) * bumpy(radius, a);
        if (i) path.lineTo(x, y);
        else path.moveTo(x, y);
      }
    };
    /** Grass that hangs into the hole. */
    const grass = (/** @type {number} */ radius) => {
      const blades = Math.floor(radius / 7);
      ctx.fillStyle = '#8cc152';
      for (let i = 0; i < blades; i++) {
        const a = (i / blades) * Math.PI * 2;
        const k = bumpy(radius + 12, a);
        const tip = k - 9 - 7 * ((i * 7) % 3);
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a - 3 / k) * k, cy + Math.sin(a - 3 / k) * k);
        ctx.lineTo(cx + Math.cos(a) * tip, cy + Math.sin(a) * tip);
        ctx.lineTo(cx + Math.cos(a + 3 / k) * k, cy + Math.sin(a + 3 / k) * k);
        ctx.fill();
      }
    };
    return (phase, seconds) => {
      const radius = phase === 'in' ? most * (1 - glide(seconds / (COVER - 0.02))) : most * glide((seconds - 0.03) / (LEAVE - 0.04));
      const open = radius > 1;
      const wall = new Path2D();
      wall.rect(0, 0, width, height);
      if (open) rim(wall, radius);
      ctx.save();
      ctx.clip(wall, 'evenodd');
      ctx.drawImage(art, 0, 0, width, height);
      ctx.restore();
      if (!open) return;
      const edge = new Path2D();
      rim(edge, radius);
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#3f2815';
      ctx.lineWidth = 20;
      ctx.stroke(edge);
      const turf = new Path2D();
      rim(turf, radius + 12);
      ctx.strokeStyle = '#8cc152';
      ctx.lineWidth = 8;
      ctx.stroke(turf);
      grass(radius);
    };
  },
};
