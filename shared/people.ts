import { mod } from '../src/math.ts';
import { figure, type Costume } from '../src/art/figure.ts';
import { surface, type Pen, oval } from '../src/art/land.ts';

type Pose = 'run' | 'rest' | 'attack' | 'stun';
const atlas = new Map<string, HTMLCanvasElement>();
// Frames use the same joint solver and embroidery plates as the original runner.
// Cache by stride so a full crowd only needs a handful of vector draws per frame.
function frame(suit: Costume, pose: Pose, phase: number) {
  const steps = pose === 'run' ? 24 : pose === 'attack' ? 21 : pose === 'stun' ? 1 : 9;
  const i = Math.floor(mod(phase, 1) * steps),
    key = suit + pose + i;
  let pic = atlas.get(key);
  if (!pic) {
    const c = surface(199, 162, 0.84);
    c.translate(79, 149);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    const t = i / steps;
    figure(
      c,
      {
        time: t * 1.56,
        distance: pose === 'run' ? t * 185 : 0,
        speed: pose === 'run' ? 226 : 0,
        lift: 0,
        vy: 0,
        slope: 0,
        landing: 0,
        dodge: 0,
        attack: pose === 'attack' ? 0.405 * (1 - t) : 0,
        side: 1,
        hurt: pose === 'stun' ? 0.81 : 0,
        guard: pose === 'rest' ? 0.22 : 0,
      },
      suit,
    );
    pic = c.canvas;
    atlas.set(key, pic);
  }
  return pic;
}
export function person(
  c: Pen,
  suit: Costume,
  x: number,
  y: number,
  h: number,
  facing: number,
  pose: Pose,
  phase: number,
  shadow = true,
) {
  if (shadow) oval(c, '#28231f5c', x, y, h * 0.32, h * 0.086);
  c.save();
  c.translate(x, y);
  c.scale(facing < 0 ? -1 : 1, 1);
  const s = h / 136;
  c.drawImage(frame(suit, pose, phase), -79 * s, -149 * s, 199 * s, 162 * s);
  c.restore();
}
