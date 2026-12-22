import { world } from '../src/world/stage.ts';
import { Stage, render } from '../src/junak/scene.ts';
import { deploy, newRoster, step, delayed } from '../../pc/junak/party.ts';
import { chapters } from '../../pc/junak/catalog.ts';
import { current } from '../../v5/src/mission.ts';
import { send } from '../src/junak/orders.ts';

const book = newRoster();
book.stars.fill(3);
const canvas = document.querySelector<HTMLCanvasElement>('#overlay')!;
const idle = { x: 0, y: 0 };
const sample = (n: number) => {
  const v = world();
  const start = performance.now();
  book.hero = n % 4;
  book.second = book.hero === 1 ? 0 : 1;
  book.joined = n % 5 === 3;
  book.weapon = (n % 3) as 0 | 1 | 2;
  const s = deploy(book, 'campaign', n, false, 1876 + n);
  const a = new Stage(canvas, innerWidth, innerHeight, s);
  const goal = current(s);
  if (goal) send(s, goal);
  for (let i = 0; i < (n === 1 ? 606 : (n % 5) * 65); i++) {
    if (delayed(s) || s.end) break;
    step(s, idle, idle);
    s.events.length = 0;
  }
  let diff = 0;
  for (const zoom of [0.79, 1.25, 1]) {
    a.zoom = zoom;
    render(a, s, 0, n % 7 === 3, [idle, idle]);
    for (let x = -880; x <= 880; x += 70)
      for (let z = -585; z <= 585; z += 66) {
        const p = v.xy(x, v.groundY(x, z), z),
          r = v.pick(p.x, p.y);
        diff = Math.max(diff, Math.hypot(x - r.x, z - r.y));
      }
  }
  return {
    place: chapters[n].place,
    weather: s.climate,
    mission: chapters[n].mission,
    diff,
    t: s.now,
    setupMs: Math.round(performance.now() - start),
  };
};
Object.assign(window, { sample, count: chapters.length });
