// مخزن مفاتيح فوق قاعدة D1 على Cloudflare، بنفس واجهة dev/memstore.mjs:
// get وgetWithMetadata وset وsetJSON (مع onlyIfNew وonlyIfMatch) وdelete وlist (مع directories).
// الـetag رقم يزيد مع كل كتابة، فالكتابة المشروطة ذرّية داخل استعلام واحد.
// الصور (بيانات ثنائية) تنقسم على أكثر من صف إذا تعدّت حد D1 للصف الواحد.
const CHUNK = 1_500_000;
const enc = new TextEncoder(), dec = new TextDecoder();

export const SCHEMA = "CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v BLOB NOT NULL, e INTEGER NOT NULL DEFAULT 1, n INTEGER NOT NULL DEFAULT 0)";

const toBuf = (v) => (v instanceof ArrayBuffer ? new Uint8Array(v) : Array.isArray(v) ? Uint8Array.from(v) : v instanceof Uint8Array ? v : null);

export function d1Store(db) {
  const chunkKey = (k, i) => "\u0000" + k + "#" + i; // ما تطلع في list لأنها تبدأ بحرف صفري
  async function read(k) {
    const r = await db.prepare("SELECT v, e, n FROM kv WHERE k = ?").bind(k).first();
    if (!r) return null;
    let v = r.v;
    if (r.n > 0) {
      const parts = [toBuf(v)];
      for (let i = 1; i <= r.n; i++) parts.push(toBuf((await db.prepare("SELECT v FROM kv WHERE k = ?").bind(chunkKey(k, i)).first())?.v || []));
      const out = new Uint8Array(parts.reduce((a, p) => a + p.length, 0));
      let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
      v = out;
    }
    return { v, e: r.e, bin: typeof v !== "string" };
  }
  const parse = (r, o) => {
    if (o?.type === "arrayBuffer") { const b = r.bin ? toBuf(r.v) : enc.encode(r.v); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); }
    const t = r.bin ? dec.decode(toBuf(r.v)) : r.v;
    return o?.type === "json" ? JSON.parse(t) : t;
  };
  async function write(k, val, o = {}) {
    let v = val, extra = [];
    if (typeof v !== "string") {
      const b = toBuf(v) || enc.encode(String(v));
      if (b.byteLength > CHUNK) { for (let i = CHUNK; i < b.byteLength; i += CHUNK) extra.push(b.slice(i, i + CHUNK)); v = b.slice(0, CHUNK); } else v = b;
    }
    const n = extra.length;
    let r;
    if (o.onlyIfNew) r = await db.prepare("INSERT INTO kv (k, v, e, n) VALUES (?, ?, 1, ?) ON CONFLICT(k) DO NOTHING RETURNING e").bind(k, v, n).first();
    else if (o.onlyIfMatch) r = await db.prepare("UPDATE kv SET v = ?, n = ?, e = e + 1 WHERE k = ? AND e = ? RETURNING e").bind(v, n, k, +o.onlyIfMatch).first();
    else r = await db.prepare("INSERT INTO kv (k, v, e, n) VALUES (?, ?, 1, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, n = excluded.n, e = kv.e + 1 RETURNING e").bind(k, v, n).first();
    if (!r) return { modified: false };
    if (n) await db.batch(extra.map((c, i) => db.prepare("INSERT INTO kv (k, v, e, n) VALUES (?, ?, 1, 0) ON CONFLICT(k) DO UPDATE SET v = excluded.v").bind(chunkKey(k, i + 1), c)));
    return { modified: true, etag: String(r.e) };
  }
  return {
    async get(k, o) { const r = await read(k); return r ? parse(r, o) : null; },
    async getWithMetadata(k, o) { const r = await read(k); return r ? { data: parse(r, o), etag: String(r.e), metadata: {} } : null; },
    setJSON: (k, d, o) => write(k, JSON.stringify(d), o),
    set: (k, d, o) => write(k, d, o),
    async delete(k) {
      const r = await db.prepare("DELETE FROM kv WHERE k = ? RETURNING n").bind(k).first();
      if (r?.n) await db.batch(Array.from({ length: r.n }, (_, i) => db.prepare("DELETE FROM kv WHERE k = ?").bind(chunkKey(k, i + 1))));
    },
    async list({ prefix = "", directories = false } = {}) {
      const { results = [] } = await db.prepare("SELECT k FROM kv WHERE k >= ? AND k < ? ORDER BY k").bind(prefix, prefix + "\uffff").all();
      const keys = results.map((r) => r.k).filter((k) => k[0] !== "\u0000");
      if (!directories) return { blobs: keys.map((key) => ({ key })), directories: [] };
      const dirs = new Set(), blobs = [];
      for (const k of keys) { const rest = k.slice(prefix.length), i = rest.indexOf("/"); if (i >= 0) dirs.add(prefix + rest.slice(0, i)); else blobs.push({ key: k }); }
      return { blobs, directories: [...dirs] };
    },
  };
}
