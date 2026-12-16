export type Mode = 'story' | 'endless' | 'daily' | 'campaign';
export const names: Record<Mode, string> = {
  campaign: 'Pohod',
  story: 'Do zore',
  endless: 'Bez kraja',
  daily: 'Izazov dana',
};
export const vows = [
  { name: 'Gorski vuk', icon: 'attack', text: 'Jači zamah od prvog koraka. Nanosiš 20% više štete.' },
  { name: 'Sokolov let', icon: 'dash', text: 'Trčiš 15% brže i češće možeš u juriš.' },
  { name: 'Kameno srce', icon: 'heart', text: 'Počinješ sa 40 više zdravlja. Svaki novi talas vraća 12.' },
] as const;
export const gifts = {
  hawk: ['Sivi soko', 'Soko se obrušava na protivnike.', 'Češće polijeće i pogađa jače.', 5],
  circle: ['Zlatno kolo', 'Oko tebe kruže dvije zlatne zvijezde.', 'Dodaje zvijezdu i pojačava kolo.', 5],
  thunder: ['Grom s Lovćena', 'Munja preskače na tri protivnika.', 'Još dva skoka i jači udar.', 5],
  trail: ['Žar', 'Iza svakog juriša ostaje vatren trag.', 'Trag duže gori i širi se.', 4],
  force: ['Gorostas', 'Svaki udar je 22% jači.', 'Još 22% snage za sve udare.', 5],
  tempo: ['Brze ruke', 'Kraći predah između zamaha.', 'Napadaš još brže.', 5],
  reach: ['Širok zamah', 'Zahvati širi luk i udaljenije mete.', 'Još veći domet i širi luk.', 4],
  wind: ['Gorski vjetar', 'Brži korak i češći juriš.', 'Korak je još brži, a predah kraći.', 4],
  pull: ['Zvijezda vodilja', 'Privlačiš zvijezde izdaleka.', 'Još veći krug privlačenja.', 3],
  heart: ['Čelično srce', 'Još 25 zdravlja i oporavak od 45.', 'Još 25 zdravlja i oporavak od 45.', 4],
  heal: ['Planinski čaj', 'Oporavi 2 zdravlja svakih 5 s.', 'Oporavi još 2 zdravlja svakih 5 s.', 4],
  cheer: ['Odjek', 'Brži poklič. Vraća još 8 zdravlja.', 'Poklič se brže puni i bolje liječi.', 3],
  bread: ['Okrepljenje', 'Odmah vrati sve zdravlje.', 'Odmah vrati sve zdravlje.', 999],
} as const;
export type Gift = keyof typeof gifts;
export type Ranks = Partial<Record<Gift, number>>;
export function rank(r: Ranks, k: Gift) {
  return r[k] ?? 0;
}
export function roll(r: Ranks, next: () => number) {
  const all = (Object.keys(gifts) as Gift[]).filter((k) => rank(r, k) < gifts[k][3] && k !== 'bread');
  const pick = (pool: Gift[]) => {
    const choice = pool[Math.floor(next() * pool.length)];
    all.splice(all.indexOf(choice), 1);
    return choice;
  };
  const offers: Gift[] = [];
  const active = all.filter((k) => k === 'hawk' || k === 'circle' || k === 'thunder' || k === 'trail');
  if (active.length) offers.push(pick(active));
  if (all.length) {
    const known = all.filter((k) => r[k] && !offers.includes(k));
    offers.push(pick(known.length && next() > 0.28 ? known : all));
  }
  while (offers.length < 3 && all.length) offers.push(pick(all));
  if (offers.length < 3) offers.push('bread');
  return offers;
}
export function attributes(r: Ranks, vow: number) {
  return {
    health: 100 + (vow === 2 ? 40 : 0) + rank(r, 'heart') * 25,
    speed: (183 + 16 * rank(r, 'wind')) * (vow === 1 ? 1.15 : 1),
    cooldown: Math.max(0.95, 2.6 - (vow === 1 ? 0.49 : 0) - rank(r, 'wind') * 0.27),
    power: 1 + (vow === 0 ? 0.2 : 0) + rank(r, 'force') * 0.22,
    radius: 106 + rank(r, 'reach') * 16,
    angle: 1.27 + rank(r, 'reach') * 0.32,
    period: 0.63 * 0.865 ** rank(r, 'tempo'),
    pickup: 97 + rank(r, 'pull') * 57,
  };
}
export const duration = 180;
export const wave = (time: number) => Math.floor(time / 30) + 1;
export const need = (level: number) => Math.floor(5 + level * 4 + level ** 1.66 * 1.2);
export function today(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Podgorica',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const value = (name: string) => parts.find((p) => p.type === name)!.value;
  return Number(value('year') + value('month') + value('day'));
}
