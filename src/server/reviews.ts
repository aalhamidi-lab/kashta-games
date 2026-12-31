import * as v from "valibot";

import { ReviewSchema, type Review } from "#protocol/review.ts";
import { summarizeAll } from "#server/review-summary.ts";

const MOST_KEPT = 5000;

type Row = Record<string, SqlStorageValue> & {
  id: string;
  evening: string;
  day: string;
  score: number;
  best: string | null;
  least: string | null;
  played: string;
  is_host: number;
  trouble: string | null;
  remark: string;
  release: string | null;
};

// why: a segment or an answer from another release is unknown here, and the rest of the review still counts.
const TolerantSchema = v.object({
  ...ReviewSchema.entries,
  best: v.fallback(ReviewSchema.entries.best, null),
  least: v.fallback(ReviewSchema.entries.least, null),
  trouble: v.fallback(ReviewSchema.entries.trouble, null),
  release: v.fallback(ReviewSchema.entries.release, null),
});

const reviewIn = ({ is_host: isHost, played, day, ...row }: Row) => {
  const known: unknown = JSON.parse(played);
  const { success, output } = v.safeParse(TolerantSchema, { ...row, played: known, isHost: isHost === 1 });
  return success ? [{ ...output, day }] : [];
};

// what: what the players said about the game when their evening closed.
export class Reviews {
  private readonly sql: SqlStorage;

  constructor(sql: SqlStorage) {
    this.sql = sql;
    // why: the table on the live site is older than these two, and SQLite cannot add a column only if it is missing.
    const columns = sql.exec<{ name: string }>("PRAGMA table_info(reviews)").toArray();
    for (const added of ["least", "release"]) {
      if (!columns.some(({ name }) => name === added)) sql.exec(`ALTER TABLE reviews ADD COLUMN ${added} TEXT`);
    }
  }

  // why: each phone sends its review again with every answer, and only the last one counts.
  save({ id, evening, score, best, least, played, isHost, trouble, remark, release }: Review, day: string) {
    this.sql.exec(
      `INSERT INTO reviews (id, evening, day, score, best, least, played, is_host, trouble, remark, release)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET score = excluded.score, best = excluded.best, least = excluded.least, played = excluded.played,
         is_host = excluded.is_host, trouble = excluded.trouble, remark = excluded.remark, release = excluded.release`,
      id,
      evening,
      day,
      score,
      best,
      least,
      JSON.stringify(played),
      isHost ? 1 : 0,
      trouble,
      remark,
      release
    );
    this.sql.exec("DELETE FROM reviews WHERE rowid <= (SELECT MAX(rowid) FROM reviews) - ?", MOST_KEPT);
  }

  summary() {
    return summarizeAll(this.sql.exec<Row>("SELECT * FROM reviews ORDER BY rowid DESC").toArray().flatMap(reviewIn));
  }

  // what: takes out one review, or all of them when it gets none.
  remove(id: string | null) {
    if (id === null) this.sql.exec("DELETE FROM reviews");
    else this.sql.exec("DELETE FROM reviews WHERE id = ?", id);
  }
}
