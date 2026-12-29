import { supported } from '../device.ts';
import { Frontispiece as Classic } from '../../../v2/src/cover.ts';
import { FieldArt as Painted } from '../../../mobile/odbrana/art.ts';
import { scenery as flat } from '../../../pc/odbrana/scenery.ts';
import { MillValley } from './cover.ts';
import { Diorama } from './scene.ts';
export { iconsWithin, portrait, postcard } from '../../../mobile/odbrana/art.ts';
export const Frontispiece = supported ? MillValley : Classic;
import { ValleyFront } from '../../../pc/odbrana/highlands.ts';
import type { Front } from '../../../mobile/odbrana/front.ts';
import type { Focus } from '../../../v2/src/board.ts';

class ValleyMap extends Painted {
  override paint(b: Front, f: Focus) {
    super.paint(b, f);
    if (!(b instanceof ValleyFront)) return;
    const c = this.ctx;
    c.save();
    c.lineWidth = 2;
    c.textAlign = 'center';
    c.font = 'bold 18px Source,sans-serif';
    for (const p of b.sites)
      if (f.order === 'slide' || b.blocked === p) {
        const q = this.a.screen(p);
        c.strokeStyle = '#ffce6a';
        c.fillStyle = '#3823129b';
        c.beginPath();
        c.arc(q.x, q.y, (b.blocked === p ? 49 : 65) * this.a.u, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.fillStyle = '#ffe199';
        c.fillText(b.blocked === p ? String(Math.ceil(5 - b.time + b.pass.since)) : '◆', q.x, q.y + 6);
      }
    const e = b.boss;
    if (e?.cast && e.aim) {
      const p = this.a.screen(e.aim);
      c.strokeStyle = '#ff7144';
      c.fillStyle = '#b232002f';
      c.beginPath();
      c.arc(p.x, p.y, (e.cast === 'barrage' ? 96 : e.cast === 'rally' ? 146 : 63) * this.a.u, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
    c.restore();
  }
}
export const FieldArt = supported ? Diorama : ValleyMap;
export const scenery = supported ? () => undefined : flat;
