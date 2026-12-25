import { PLAYABLE, type Segment } from "#game/index.ts";
import type { DayStats, PlayCount } from "#protocol/owner.ts";

const STATS_DAYS = 14;
const DAY_MS = 86_400_000;
const SAUDI_MS = 3 * 3_600_000;

export type Counted = "visitors" | "games" | "players" | `play:${Segment}`;

type Row = Record<string, SqlStorageValue> & { day: string; what: Counted; total: number };

// why: a day in the owner's table starts at midnight in Saudi Arabia, not in London.
export const saudiDay = (at: number) => new Date(at + SAUDI_MS).toISOString().slice(0, 10);

// what: how many came and what they played, day by day. No name is ever among them.
export class Numbers {
  private readonly sql: SqlStorage;

  constructor(sql: SqlStorage) {
    this.sql = sql;
  }

  count(what: Counted) {
    const add = "INSERT INTO days VALUES (?, ?, 1) ON CONFLICT (day, what) DO UPDATE SET total = total + 1";
    this.sql.exec(add, saudiDay(Date.now()), what);
  }

  days(): DayStats[] {
    const now = Date.now();
    const since = saudiDay(now - STATS_DAYS * DAY_MS);
    const rows = this.sql.exec<Row>("SELECT day, what, total FROM days WHERE day > ?", since).toArray();
    return Array.from({ length: STATS_DAYS }, (_, back) => {
      const day = saudiDay(now - back * DAY_MS);
      const totalOf = (what: Counted) => rows.find(row => row.day === day && row.what === what)?.total ?? 0;
      return { day, visitors: totalOf("visitors"), games: totalOf("games"), players: totalOf("players") };
    });
  }

  // what: how often each segment was played since the counting began, the most played first.
  plays(removed: readonly Segment[]): PlayCount[] {
    const query = "SELECT what, SUM(total) AS total FROM days WHERE what LIKE 'play:%' GROUP BY what";
    const totals = new Map(
      this.sql
        .exec<Pick<Row, "what" | "total">>(query)
        .toArray()
        .map(({ what, total }) => [what, total])
    );
    return PLAYABLE.map(segment => ({ segment, count: totals.get(`play:${segment}`) ?? 0 }))
      .filter(({ segment, count }) => count > 0 || !removed.includes(segment))
      .toSorted((a, b) => b.count - a.count);
  }
}
