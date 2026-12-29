import type { Focus } from '../../../v2/src/board.ts';
import type { ValleyFront, Veteran } from '../../../pc/odbrana/highlands.ts';
import { gold, ink, aqua, path, type Ink } from '../world/ink.ts';
import { clamp, pose, stone, wood } from '../world/carve.ts';
import type { Brook } from '../world/brook.ts';
import type { Valley } from './atlas.ts';

export function battlefieldOrders(
  a: Valley,
  i: Ink,
  b: ValleyFront,
  focus: Focus,
  river: Brook | undefined,
  low: boolean,
) {
  const c = i.c,
    v = a.v,
    gate = b.blocked,
    age = b.time - b.pass.since;
  const drop = gate ? (low ? 1 : clamp(Math.min(age * 3, (5 - age) * 2))) : 0;
  if (river) {
    const p = gate?.bridge ? a.ground(gate) : { x: 0, y: 0 };
    river.lowerDeck(p.x, p.y, gate?.bridge ? drop : 0);
  }
  if (focus.order === 'slide')
    for (const site of b.sites) {
      const p = a.screen(site, 5);
      a.circle(i, site, 65, gold, 2, '#ffd44230', true);
      c.save();
      c.translate(p.x, p.y);
      path(c, 'M0 -17L17 0L0 17L-17 0Z', ink, gold, 2);
      path(c, site.bridge ? 'M-9 5V-4H9V5H6Q0 -6 -6 5Z' : 'M-10 5L-3 -6L0 0L4 -8L10 5Z', gold, ink, 1);
      c.restore();
    }
  if (gate) {
    const [x, y, z] = a.at(gate);
    for (let j = 0; j < (low ? 7 : 16); j++) {
      const u = j * 2.4,
        d = 8 + (j % 5) * 7;
      const px = x + Math.cos(u) * d,
        pz = z + Math.sin(u) * d,
        py = v.groundY(px, pz);
      const fall = low ? 0 : clamp(1 - age * 2.1 - j * 0.015);
      if (gate.bridge && j % 3 === 0)
        v.put('splinter', pose(px, py + 5 + fall * 37, pz, u, fall * u + 0.19, u * fall, drop), (g) =>
          g.block(0, 0, 0, 32, 4, 6, 0x8a5438, wood, 0.5),
        );
      else
        v.put(
          'scree',
          pose(px, py + 4 + fall * 64, pz, u, fall * u, u * fall, drop * (0.65 + (j % 4) * 0.19)),
          (g) => g.oval(0, 0, 0, 13, 12, 10, 0x826b53, stone, 7),
        );
      if (!low && age < 1)
        v.dust.add(px, y + age * 42, pz, 29, 22, gate.bridge ? 0xabcadb : 0xc5a57b, 0.6 * (1 - age));
    }
    a.circle(i, gate, 49, gold, 1.6, '#ffa52127');
    const p = a.screen(gate, 30);
    c.save();
    c.translate(p.x, p.y);
    c.beginPath();
    c.arc(0, 0, 11, 0, Math.PI * 2);
    c.fillStyle = ink;
    c.fill();
    c.beginPath();
    c.arc(0, 0, 11, -Math.PI / 2, Math.PI * (1.5 - 0.4 * age));
    c.strokeStyle = gold;
    c.lineWidth = 2;
    c.stroke();
    c.fillStyle = gold;
    c.textAlign = 'center';
    c.font = 'bold 14px Source,sans-serif';
    c.fillText(String(Math.ceil(5 - age)), 0, 5);
    c.restore();
  }
  const boss = b.boss;
  if (boss?.cast && boss.aim) {
    const remaining = clamp((boss.until! - b.time) / 2.3);
    const radius = boss.cast === 'barrage' ? 96 : boss.cast === 'rally' ? 146 : 63;
    a.circle(i, boss.aim, radius, '#ff6e48', 2, '#ff430e24', true);
    a.circle(i, boss.aim, radius * remaining, '#ffd77b', 2);
    a.circle(i, boss, 60, aqua, 2, '#5cd6bc17', true);
    if (boss.cast === 'barrage') i.line(a.screen(boss, 27), a.screen(boss.aim, 46), '#ff9865', 1.8);
  }
  if (a.u < 0.41) return;
  for (const e of b.enemies as Veteran[]) {
    if (!e.tactic || e.hp <= 0 || (e.tactic === 'shield' && e.hp <= e.max / 2)) continue;
    const p = a.screen(e, e.kind === 'horse' ? 64 : 49);
    c.save();
    c.translate(p.x, p.y);
    path(
      c,
      e.tactic === 'shield'
        ? 'M-5 -5H5V1Q4 5 0 7Q-4 5 -5 1Z'
        : e.tactic === 'scatter'
          ? 'M-7 -4H-3V4H-7ZM3 -4H7V4H3Z'
          : 'M-5 -5L6 0L-5 5L-2 0Z',
      gold,
      ink,
      1.6,
    );
    c.restore();
  }
}
