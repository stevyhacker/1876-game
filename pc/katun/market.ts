import { clamp, random } from '../../src/math.ts';
import {
  give,
  affordable,
  neighbours,
  deliver,
  contents,
  type Farm,
  type Stock,
  type Bill,
} from '../../mobile/katun/household.ts';
import { supplies } from '../../v6/src/year.ts';

export const goods: Stock[] = [...supplies, ...contents.filter((k) => k !== 'coins')];
const worth: Record<Stock, number> = {
  wood: 2,
  stone: 2,
  hay: 1,
  milk: 2,
  cheese: 5,
  rye: 3,
  flax: 3,
  cabbage: 2,
  wool: 3,
  cream: 6,
  aged: 13,
  rug: 11,
  cloth: 12,
  bread: 5,
  coins: 1,
};
const surpluses: Stock[][] = [
  ['rye', 'hay', 'flax', 'bread'],
  ['wood', 'stone', 'cabbage', 'cloth'],
  ['wool', 'milk', 'cheese', 'aged'],
];
const need: Stock[][] = [
  ['wool', 'aged', 'rug'],
  ['hay', 'cream', 'cheese'],
  ['flax', 'bread', 'rye'],
];
type Village = {
  stock: Record<Stock, number>;
  cash: number;
  people: number;
  flows: number;
  tax: number;
  export: Stock;
  demand: Stock;
  road: number;
};
export type Commerce = {
  towns: Village[];
  barter: number;
  families: number;
  hunger: number;
  paid: number;
  accounts: number[];
  milled: number;
  period: number;
};
export type Homestead = Farm & Commerce;
const produce = (i: number, k: Stock) => surpluses[i].includes(k);
export const hungerGoods: Stock[] = ['bread', 'cabbage', 'rye', 'cheese'];
export function towns(): Commerce {
  return {
    towns: neighbours.map((_, i) => {
      const rng = random(1876 + i * 41);
      const stock = Object.fromEntries(
        goods.map((k) => [k, Math.floor(5 + rng() * 6 + (produce(i, k) ? 8 : 0))]),
      ) as Record<Stock, number>;
      return {
        stock,
        cash: 45 + i * 9,
        people: 17 + i * 5,
        flows: 0,
        tax: 0,
        export: surpluses[i][0],
        demand: need[i][0],
        road: 0,
      };
    }),
    barter: 0,
    families: 0,
    hunger: 0,
    paid: 0,
    accounts: [],
    milled: 0,
    period: 0,
  };
}
export const homes = (s: Farm) => s.maps[0].filter((h) => h?.kind === 'home' && !h.build).length;
export const housing = (s: Homestead) => Math.max(0, homes(s) - 1);
export const reserve = (s: Homestead) => hungerGoods.reduce((n, k) => n + s.stock[k], 0);
export function recruit(s: Homestead) {
  if (s.creative || s.families >= housing(s) || !affordable(s, { coins: 6, hay: 3 })) return false;
  give(s, { coins: 6, hay: 3 }, -1);
  s.families++;
  s.reputation += 3;
  return true;
}
export function price(s: Homestead, i: number, k: Stock, buy: boolean) {
  const town = s.towns[i];
  // Local shortages drive up both quotes. Transport and barter margins
  // always leave a spread, so the same merchant cannot be farmed for cash.
  const season =
    (k === 'hay' && s.season === 3) || (k === 'wood' && s.season > 1) || (k === 'cheese' && s.season === 2)
      ? 1.24
      : 1;
  const demand = k === town.demand ? 1.34 : k === town.export ? 0.74 : 1;
  const discount = Math.min(0.16, s.friendship[i] * 0.018 + town.road * 0.04);
  const pressure = clamp((13 - town.stock[k]) / 18 + 0.92, 0.65, 1.65);
  const mid = Math.max(1, worth[k] * season * demand * pressure);
  return buy
    ? Math.max(2, Math.ceil(mid * (1.16 - discount)))
    : Math.max(1, Math.floor(mid * (0.73 + discount)));
}
export function availableDeal(s: Homestead, i: number, k: Stock, buy: boolean) {
  const town = s.towns[i];
  if (!town || !goods.includes(k)) return false;
  const cost = price(s, i, k, buy);
  return buy ? town.stock[k] > 0 && s.stock.coins >= cost : s.stock[k] > 0 && town.cash >= cost;
}
export function deal(s: Homestead, i: number, k: Stock, buy: boolean) {
  if (!availableDeal(s, i, k, buy)) return false;
  const town = s.towns[i],
    n = price(s, i, k, buy),
    change = buy ? 1 : -1;
  town.stock[k] -= change;
  town.cash += change * n;
  town.flows++;
  s.stock[k] += change;
  s.stock.coins -= change * n;
  s.barter++;
  s.trades++;
  if (!buy && town.demand === k && town.tax < 3) {
    town.tax++;
    s.reputation++;
  }
  if (!buy && town.flows % 8 === 0) s.friendship[i]++;
  if (s.friendship[i] >= 3 && !s.unlocked.includes(i + 1)) s.unlocked.push(i + 1);
  return true;
}
export function improveRoad(s: Homestead, i: number) {
  const v = s.towns[i];
  if (!v) return false;
  const fee = roadCost(s, i);
  if (v.road >= 2 || !affordable(s, fee) || s.friendship[i] < 2 + v.road) return false;
  if (!s.creative) give(s, fee, -1);
  v.road++;
  s.reputation += 6;
  return true;
}
export const roadCost = (s: Homestead, i: number): Bill => ({
  wood: 5,
  stone: 6,
  coins: 8 + (s.towns[i]?.road ?? 0) * 6,
});
export function contract(s: Homestead, i: number) {
  if (!deliver(s, i)) return false;
  if (s.friendship[i] >= 3 && !s.unlocked.includes(i + 1)) s.unlocked.push(i + 1);
  const town = s.towns[i];
  town.people++;
  town.cash += 8;
  town.flows++;
  return true;
}
export function tickTrade(s: Homestead, dt: number) {
  s.period += dt;
  while (s.period >= 14) {
    s.period -= 14;
    for (const [i, town] of s.towns.entries()) {
      for (const k of goods) {
        const demand = k === town.demand ? 1 : 0;
        const rate = produce(i, k) ? 2 + town.road : town.stock[k] < 3 ? 1 : 0;
        town.stock[k] = clamp(town.stock[k] + rate - demand, 0, 32 + town.road * 8);
      }
      town.cash = Math.min(82 + town.people * 2, town.cash + 5 + town.road * 2);
    }
    if (!s.creative && s.families > s.hunger) {
      // Active households send the surplus from their gardens and woodlots.
      s.stock.wood += s.families - s.hunger;
      if (s.season !== 3) s.stock.hay += Math.ceil((s.families - s.hunger) / 2);
      s.milled += s.families - s.hunger;
    }
  }
}
export function settleTrade(s: Homestead) {
  const stamp = (s.year - 1876) * 4 + s.season;
  for (const [i, town] of s.towns.entries()) {
    town.export = surpluses[i][(stamp + i) % surpluses[i].length];
    town.demand = need[i][(stamp + i) % need[i].length];
    town.tax = 0;
    town.cash += 6 + town.road * 4;
    for (const k of goods) {
      town.stock[k] = clamp(town.stock[k] + (produce(i, k) ? 5 : 1) - (need[i].includes(k) ? 3 : 2), 0, 44);
    }
  }
  s.paid = 0;
  s.hunger = 0;
  for (let i = 0; i < s.families; i++) {
    const meal = hungerGoods.find((k) => s.stock[k] > 0);
    if (!meal) {
      s.hunger++;
      continue;
    }
    s.stock[meal]--;
    s.paid += 3;
    s.stock.coins += 3;
    s.reputation++;
  }
  s.accounts.push(s.stock.coins);
  if (s.accounts.length > 12) s.accounts.shift();
}
export function provision(s: Homestead) {
  const meal = hungerGoods.find((k) => s.stock[k] > 0);
  if (!s.hunger || !meal) return false;
  s.stock[meal]--;
  s.hunger--;
  s.paid += 3;
  s.stock.coins += 3;
  s.reputation++;
  return true;
}
