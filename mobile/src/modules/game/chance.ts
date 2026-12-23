export type Random = () => number;

export const pick = <T>(items: readonly T[], random: Random): T | undefined =>
  items[Math.floor(random() * items.length)];

export const shuffle = <T>(items: readonly T[], random: Random): T[] =>
  items
    .map(item => ({ item, order: random() }))
    .sort((a, b) => a.order - b.order)
    .map(({ item }) => item);

interface FreshPick<T> {
  items: readonly T[];
  keyOf: (item: T) => string;
  used: readonly string[];
  prefer?: (item: T) => boolean;
  random: Random;
}

export const pickFresh = <T>({ items, keyOf, used, prefer, random }: FreshPick<T>) => {
  const seen = new Set(used);
  const fresh = items.filter(item => !seen.has(keyOf(item)));
  const pool = fresh.length > 0 ? fresh : items;
  const preferred = prefer === undefined ? [] : pool.filter(prefer);
  const item = pick(preferred.length > 0 ? preferred : pool, random);
  if (item === undefined) return null;

  const finished = new Set(fresh.length > 0 ? [] : items.map(keyOf));
  return { item, used: [...used.filter(key => !finished.has(key)), keyOf(item)] };
};
