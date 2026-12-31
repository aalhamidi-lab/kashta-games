import type { Question } from "#content/schema.ts";
import written from "#content/verse-origins.json" with { type: "json" };

const ORIGINS = new Map(Object.entries(written).map(([id, endings]) => [id, new Map(Object.entries(endings))]));

// why: found by the words of the ending, so one that the owner rewrites has no surah and never the wrong one.
export const originsOf = ({ id }: Pick<Question, "id">, options: string[]) => {
  const known = ORIGINS.get(id);
  return known === undefined ? [] : options.map(option => known.get(option) ?? "");
};
