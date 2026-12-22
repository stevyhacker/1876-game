import { Ink } from './ink.ts';

let engine: Ink | undefined;
let previous: AbortController | undefined;
let nextWalk = false;

export function mount(parent: HTMLElement, cover: boolean) {
  previous?.abort();
  const controller = (previous = new AbortController());
  const ink = (engine ??= new Ink());
  parent.replaceChildren(ink.canvas);
  ink.begin(cover);
  return { ink, signal: controller.signal };
}
export function walkNext() {
  nextWalk = true;
}
export function wantsWalk() {
  const first = nextWalk;
  nextWalk = false;
  return first;
}
