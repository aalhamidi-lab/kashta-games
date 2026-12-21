// مخزن في الذاكرة يحاكي Netlify Blobs للتشغيل المحلي والاختبارات
// يدعم: onlyIfNew وonlyIfMatch (etag) وgetWithMetadata وlist مع directories
export function memStore() {
  const mem = new Map(), tags = new Map();
  let n = 0;
  const parse = (v, o) => (o?.type === "json" ? JSON.parse(v) : v);
  const put = (k, v) => { mem.set(k, v); tags.set(k, "e" + ++n); return { modified: true, etag: tags.get(k) }; };
  const guard = (k, o) => (o?.onlyIfNew && mem.has(k)) || (o?.onlyIfMatch && tags.get(k) !== o.onlyIfMatch);
  return {
    mem,
    async get(k, o) { return mem.has(k) ? parse(mem.get(k), o) : null; },
    async getWithMetadata(k, o) { return mem.has(k) ? { data: parse(mem.get(k), o), etag: tags.get(k), metadata: {} } : null; },
    async setJSON(k, d, o) { return guard(k, o) ? { modified: false } : put(k, JSON.stringify(d)); },
    async set(k, d, o) { return guard(k, o) ? { modified: false } : put(k, d); },
    async delete(k) { mem.delete(k); tags.delete(k); },
    async list({ prefix = "", directories = false } = {}) {
      const keys = [...mem.keys()].filter((k) => k.startsWith(prefix));
      if (!directories) return { blobs: keys.map((key) => ({ key })), directories: [] };
      const dirs = new Set(), blobs = [];
      for (const k of keys) { const rest = k.slice(prefix.length), i = rest.indexOf("/"); if (i >= 0) dirs.add(prefix + rest.slice(0, i)); else blobs.push({ key: k }); }
      return { blobs, directories: [...dirs] };
    },
  };
}
