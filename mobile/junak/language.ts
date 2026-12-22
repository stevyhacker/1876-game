import { t, english } from '../core/platform.ts';
import { names, vows, gifts, type Mode, type Gift } from '../../v5/src/abilities.ts';
import { goalText } from '../../v5/src/mission.ts';
import { chapters } from './chronicle.ts';
import type { Journey } from './adventure.ts';

const en: Record<Gift, [string, string, string]> = {
  hawk: ['Grey falcon', 'A falcon dives at nearby foes.', 'The falcon strikes harder and more often.'],
  circle: ['Golden circle', 'Two golden stars orbit you.', 'Add another star and strengthen the circle.'],
  thunder: ['Thunder of Lovćen', 'Lightning leaps between three foes.', 'More power and two more leaps.'],
  trail: ['Embers', 'Each dash leaves a trail of fire.', 'The trail grows wider and burns longer.'],
  force: ['Giant', 'All hits deal 22% more damage.', 'Add 22% to the power of every hit.'],
  tempo: ['Quick hands', 'Swing more often.', 'Shorten the interval again.'],
  reach: ['Wide sweep', 'Reach further with a wider arc.', 'Increase range and arc again.'],
  wind: ['Mountain wind', 'Move faster and dash more often.', 'Gain more speed and dash even sooner.'],
  pull: ['Guiding star', 'Draw in distant stars.', 'Increase your pickup range.'],
  heart: ['Heart of steel', 'Gain 25 health capacity and heal 45.', 'Gain another 25 capacity and heal 45.'],
  heal: ['Mountain tea', 'Recover 2 health every 5 seconds.', 'Recover 2 more health every 5 seconds.'],
  cheer: ['Echo', 'Rally faster and restore 8 more health.', 'Charge faster and recover more health.'],
  bread: ['Second wind', 'Recover all your health.', 'Recover all your health.'],
};
export const label = (k: Gift) => (english ? en[k][0] : gifts[k][0]);
export const detail = (k: Gift, upgrade: boolean) => (english ? en[k] : gifts[k])[upgrade ? 2 : 1];
export const pledge = (i: number) => t(vows[i].name, ['Mountain wolf', 'Falcon flight', 'Stone heart'][i]);
export const vowBody = (i: number) =>
  t(
    vows[i].text,
    [
      'Start with 20% more power.',
      'Move 15% faster and dash more often.',
      'Start with 40 more health. Each wave or checkpoint restores 12.',
    ][i],
  );
export const modeName = (m: Mode) =>
  t(names[m], { campaign: 'Campaign', story: 'Until dawn', daily: 'Daily challenge', endless: 'Endless' }[m]);
export const seal = t('Pečat', 'Seal'),
  camp = t('Pohod', 'Campaign'),
  roster = t('Junaci', 'Heroes'),
  trials = t('Izazovi', 'Challenges'),
  again = t('Ponovi', 'Retry'),
  morning = t('Do zore', 'Until dawn'),
  settings = t('Opcije', 'Settings');
export const locations = english
  ? {
      letter: 'Letter',
      fire: 'Fire',
      scout: 'Scout',
      chief: 'Camp',
      home: 'Destination',
      cart: 'Cart',
      flag: 'Flag',
      seal: 'Seal',
    }
  : undefined;
const goals: Record<string, string> = {
  'Odnesi pisma u kulu': 'Take the letters to the tower',
  'Pokupi pisma': 'Gather the letters',
  'Zapali vatre': 'Light the fires',
  'Vrati se do karavana': 'Return to the cart',
  'Prati karavan': 'Escort the cart',
  'Izvedi četu iz klanca': 'Lead the team out',
  'Savladaj stražu': 'Clear the guards',
  'Oslobodi izviđače': 'Free the scouts',
  'Sačuvaj barjak': 'Guard the flag',
  'Podigni barjak': 'Raise the flag',
  'Savladaj pašu': 'Defeat the commander',
  'Savladaj zapovjednike': 'Take the camps',
  'Paša je na visoravni!': 'The commander has arrived!',
  'Zapovjednik tabora': 'Camp leader',
  Zasjeda: 'Ambush',
  'Raščisti put karavanu!': 'Clear the road!',
  'Odbij posljednju zasjedu': 'Repel the last ambush',
  'Sa sjeverozapada!': 'From the northwest!',
  'Četa zdesna!': 'From the right!',
  'Dolaze s juga!': 'From the south!',
  'Posljednji nalet!': 'Last wave!',
  'Pojačanje s oba krila!': 'Reinforcements on both sides!',
  'Paša je pao': 'Victory',
  'podigni barjak!': 'raise the flag!',
  'Tabor je osvojen!': 'Camp taken!',
  'Pronađen je pečat!': 'Seal found!',
  'Oslobodi prolaz!': 'Clear the pass!',
  Pisma: 'Letters',
  'Vatra je upaljena!': 'Beacon lit!',
  'Izviđač je slobodan!': 'Scout freed!',
  'Sa izviđačima oslobodi prolaz!': 'Clear the pass with your scouts!',
};
export const translate = (text: string) =>
  !english
    ? text
    : text
        .split(' · ')
        .map((k) => goals[k] ?? k)
        .join(' · ');
export const objective = (s: Journey) => translate(goalText(s));
export function hint(s: Journey) {
  if (!s.quest) return t('Povuci za kretanje · Napad je automatski', 'Drag to move · Attacks are automatic');
  const q = s.quest,
    l = chapters[q.id];
  if (!q.id) return t('Dodirni put ili povuci prstom', 'Tap a path or drag to move');
  if (l.mission === 'fires') return t('Stani u krug da zapališ vatru', 'Stand in the circle to light the fire');
  if (l.mission === 'defend') return t('Ostani uz barjak', 'Stay by the flag');
  if (l.mission === 'caravan') return t('Kreći se uz karavan', 'Keep close to the cart');
  return t('Prati zlatnu strelicu', 'Follow the gold arrow');
}
export const guard = t('Junak', 'Hero'),
  elite = t('Podvig', 'Heroic'),
  next = t('Dalje', 'Next'),
  resume = t('Nastavi', 'Resume');
export const level = t('Nivo', 'Level'),
  points = t('Bodovi', 'Points'),
  wave = t('Talas', 'Wave'),
  best = t('Rekord', 'Best');
export const notes = t('Ljetopis', 'Records'),
  learn = t('Znanje', 'Training'),
  gear = t('Oprema', 'Gear'),
  links = t('Spojevi', 'Fusions'),
  help = t('Vodič', 'Guide');
export const zones = t(
  'Plavi izvori liječe, žar ubrzava zamah, a ljubičasto blato usporava korak.',
  'Blue springs heal, embers speed up swings, and purple mud slows you down.',
);
export const relicTip = t(
  'Sakupi pečat i završi označeno poglavlje.',
  'Collect the seal and finish its chapter.',
);
