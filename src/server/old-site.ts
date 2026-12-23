import * as v from "valibot";

const TextRowSchema = v.nullable(v.object({ v: v.string() }));
// why: the old site cut a very large picture into several rows, and such a picture is too large for this one.
const BytesRowSchema = v.nullable(
  v.object({ v: v.union([v.instance(ArrayBuffer), v.array(v.number())]), n: v.literal(0) })
);

const rowOf = (database: D1Database, key: string) =>
  database.prepare("SELECT v, n FROM kv WHERE k = ?").bind(key).first();

// what: what the old site's owner saved there, or null when nothing was ever changed.
export const oldContent = async (database: D1Database): Promise<unknown> => {
  const row = v.parse(TextRowSchema, await rowOf(database, "content"));
  return row === null ? null : JSON.parse(row.v);
};

export const oldImage = async (database: D1Database, id: string) => {
  const row = v.safeParse(BytesRowSchema, await rowOf(database, `img/${id}`));
  if (!row.success || row.output === null) return null;
  const { v: bytes } = row.output;
  return bytes instanceof ArrayBuffer ? bytes : Uint8Array.from(bytes).buffer;
};
