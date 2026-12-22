import { Brook } from '../world/brook.ts';
import type { Chapter } from '../../../v5/src/chapters.ts';
const crossings: Record<string, [number, number, number, boolean?, boolean?]> = {
  Bišina: [-153, 58, 65, true],
  Zeta: [-292, 51, 127],
  'Rijeka Crnojevića': [-547, 73, 83, true],
  Morača: [116, 51, 78, true, true],
  Bjelasica: [2, 43, 77],
  'Biogradska gora': [371, 48, 96],
  Tara: [-167, 78, 83, false],
  'Ivanova korita': [33, 44, 59, true],
  Vilusi: [-154, 41, 78],
};

export function riverAt(i: number, mission: Chapter, icy = false) {
  if (!crossings[mission.place]) return;
  const [centre, radius, amplitude, arch, across] = crossings[mission.place];
  const stream = new Brook({
    seed: 10249 + i,
    line: (z) => centre + amplitude * (0.76 * Math.sin(z * 0.007 + i) + 0.24 * Math.cos(z * 0.0123 - 0.4)),
    height: (z) => -9 - z * 0.015 + 2 * Math.sin(z * 0.017 + i),
    radius,
    horizontal: across,
    icy,
  });
  for (const path of mission.roads) stream.road(path, 68, arch);
  return stream;
}
