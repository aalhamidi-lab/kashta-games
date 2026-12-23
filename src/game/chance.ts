export type Random = () => number;

export const pickOne = <T>(items: readonly T[], random: Random): T | undefined =>
  items[Math.floor(random() * items.length)];

export const shuffle = <T>(items: readonly T[], random: Random): T[] =>
  items
    .map(item => ({ item, order: random() }))
    .sort((a, b) => a.order - b.order)
    .map(({ item }) => item);

interface FreshDraw<T> {
  items: readonly T[];
  used: readonly string[];
  prefer?: (item: T) => boolean;
  random: Random;
}

// what: draws an item nobody has seen in this game. Once the pool runs out, it starts over.
export const drawFresh = <T extends { id: string }>({ items, used, prefer, random }: FreshDraw<T>) => {
  const seen = new Set(used);
  const fresh = items.filter(item => !seen.has(item.id));
  const pool = fresh.length > 0 ? fresh : items;
  const preferred = prefer === undefined ? [] : pool.filter(prefer);
  const item = pickOne(preferred.length > 0 ? preferred : pool, random);
  if (item === undefined) return null;

  const restarted = new Set(fresh.length > 0 ? [] : items.map(({ id }) => id));
  return { item, used: [...used.filter(id => !restarted.has(id)), item.id] };
};
