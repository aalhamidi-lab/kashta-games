export type Random = () => number;

export const pickOne = <T>(items: readonly T[], random: Random): T | undefined =>
  items[Math.floor(random() * items.length)];

export const shuffle = <T>(items: readonly T[], random: Random): T[] =>
  items
    .map(item => ({ item, order: random() }))
    .sort((a, b) => a.order - b.order)
    .map(({ item }) => item);

interface Graded {
  id: string;
  level?: number | null;
}

const UNGRADED = 2;

// what: the items of a level, or of the nearest one that still has any.
const nearest = <T extends Graded>(items: T[], wanted: number) => {
  const away = ({ level }: T) => Math.abs((level ?? UNGRADED) - wanted);
  const least = Math.min(...items.map(away));
  return items.filter(item => away(item) === least);
};

interface FreshDraw<T> {
  items: readonly T[];
  used: readonly string[];
  prefer?: (item: T) => boolean;
  level?: number | null;
  random: Random;
}

// what: draws an item nobody has seen in this game. Once the pool runs out, it starts over.
export const drawFresh = <T extends Graded>({ items, used, prefer, level = null, random }: FreshDraw<T>) => {
  const seen = new Set(used);
  const fresh = items.filter(item => !seen.has(item.id));
  const left = fresh.length > 0 ? fresh : [...items];
  const pool = level === null ? left : nearest(left, level);
  const preferred = prefer === undefined ? [] : pool.filter(prefer);
  const item = pickOne(preferred.length > 0 ? preferred : pool, random);
  if (item === undefined) return null;

  const restarted = new Set(fresh.length > 0 ? [] : items.map(({ id }) => id));
  return { item, used: [...used.filter(id => !restarted.has(id)), item.id] };
};
