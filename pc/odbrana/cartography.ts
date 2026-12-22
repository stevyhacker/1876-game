import { chapters } from '../../mobile/odbrana/campaign.ts';
import * as atlas from '../core/atlas.ts';
const short = (ch: number) => chapters[ch].end - chapters[ch].start === 2;
export const markers = (ch: number) => atlas.markers(ch, short(ch));
export const paintAtlas = (canvas: HTMLCanvasElement, ch: number) => atlas.paintAtlas(canvas, ch, short(ch));
