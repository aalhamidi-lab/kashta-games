// why: 10,000 units a day are free for the live site and its trial copy together, and a question takes 25 at most.
const MOST_IN_A_DAY = 200;

const KEY = "compared";

interface Used {
  day: string;
  count: number;
}

// why: the free share starts again at midnight UTC, not in Saudi Arabia.
export const takeShare = ({ kv }: DurableObjectStorage, now: number) => {
  const day = new Date(now).toISOString().slice(0, 10);
  const used = kv.get<Used>(KEY);
  const count = used?.day === day ? used.count : 0;
  if (count >= MOST_IN_A_DAY) return false;
  kv.put(KEY, { day, count: count + 1 } satisfies Used);
  return true;
};
