import { Basin, settlement } from '../../v5/src/basin.ts';
import { projectLand } from './projection.ts';
import { edge, type Stone } from '../../v5/src/field.ts';
import { pine, surface, type Pen } from '../../src/art/land.ts';
import { tree } from '../../shared/country.ts';
import { smoke } from '../../shared/homestead.ts';
import { random } from '../../src/math.ts';

// Group trees and settlements beyond the walkable area. Project each
// cluster independently so the camera can move, shake and change perspective.
type Cluster = {
  x: number;
  y: number;
  width: number;
  height: number;
  paint: (c: Pen) => boolean;
  image?: HTMLCanvasElement;
  chimney?: boolean;
  phase: number;
};
export class Hillside extends Basin {
  private readonly woods: Cluster[] = [];
  private readonly hamlet: Cluster[] = [];

  private readonly obstacles = new Map<Stone, HTMLCanvasElement>();

  // Keep one image per fixed prop for this stage. Their depth, projection and
  // opacity still change every frame, including for the second player.
  override still(q: Stone, draw: (c: Pen) => void) {
    let image = this.obstacles.get(q);
    const w =
      q.kind === 'rock' ? Math.ceil(4 * q.r + 12) : q.kind === 'hut' ? 204 : q.kind === 'pine' ? 126 : 92;
    const h = q.kind === 'rock' ? Math.ceil(2.5 * q.r + 34) : q.kind === 'pine' ? 200 : 88;
    if (!image) {
      const c = surface(w, h, 2);
      c.translate(w / 2, h - 28);
      draw(c);
      image = c.canvas;
      this.obstacles.set(q, image);
    }
    this.c.drawImage(image, -w / 2, 28 - h, w, h);
  }
  protected override land(cut: number) {
    if (!projectLand(this, cut)) super.land(cut);
  }
  private prepare() {
    const p = this.colors;
    for (let i = -7; i <= 7; i++) {
      for (const sign of [-1, 1]) {
        // Every group owns its own seed. Panning past a neighbour cannot
        // change the position, shape or colour of the next tree.
        const r = random(i * 3246 + (sign < 0 ? 21 : 129));
        const x = sign * (edge.x + 28 + r() * 66),
          y = edge.y + 36 + r() * 35,
          h = 48 + r() * 77,
          conifer = r() > 0.3;
        this.woods.push({
          x,
          y: i * 105,
          width: 172,
          height: 194,
          phase: 0,
          paint: (c) => {
            tree(c, 0, 0, h, p, r, conifer);
            return false;
          },
        });
        if (i % 2)
          this.woods.push({
            x: i * 150 + sign * 14,
            y,
            width: 78,
            height: 122,
            phase: 0,
            paint: (c) => {
              pine(c, 0, 0, 79, p.tree[0], random(6841 + i * 23 + sign), p.tree[1]);
              return false;
            },
          });
      }
      const r = random(4291 + i);
      this.hamlet.push({
        x: i * 145 + r() * 21,
        y: -632 + r() * 15,
        width: 328,
        height: 206,
        phase: i,
        paint: (c) => settlement(c, p, i, r),
      });
    }
  }
  protected override fringe(t: number, cut: number) {
    if (!this.woods.length) this.prepare();
    for (const item of this.woods) this.cluster(item, t);
    if (cut > -40) for (const item of this.hamlet) this.cluster(item, t);
  }
  private cluster(item: Cluster, t: number) {
    const { x, y, s } = this.locate(item);
    const w = item.width,
      h = item.height;
    const left = x - s * w * 0.5,
      top = y - s * (h - 36);
    if (left >= this.w || top >= this.h || left + s * w <= 0 || top + s * h <= 0) return;
    if (!item.image) {
      const g = surface(w, h, 2);
      g.lineJoin = 'round';
      g.lineCap = 'round';
      g.translate(w * 0.5, h - 36);
      item.chimney = item.paint(g);
      item.image = g.canvas;
    }
    this.c.drawImage(item.image, left, top, w * s, h * s);
    if (item.chimney) smoke(this.c, x + 13 * s, y - 84 * s, s, t + item.phase);
  }
}
