import { supported } from '../device.ts';
import { Dusk as Mural } from '../../../v5/src/cover.ts';
import { Stage as Classic, render as paint } from '../../../pc/junak/scene.ts';
import { Dusk as Watch } from './cover.ts';
import { Stage as Relief, render as draw } from './scene.ts';

export const Dusk = supported ? Watch : Mural;
export const Stage = supported ? Relief : Classic;
export const render = supported ? draw : paint;
