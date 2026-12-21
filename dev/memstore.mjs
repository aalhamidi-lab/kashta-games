// مخزن في الذاكرة يحاكي Netlify Blobs للتشغيل المحلي والاختبارات
export function memStore() {
  const mem = new Map();
  return {
    mem,
    async get(k, o) { if (!mem.has(k)) return null; const v = mem.get(k); return o?.type === "json" ? JSON.parse(v) : v; },
    async setJSON(k, d, o) { if (o?.onlyIfNew && mem.has(k)) return { modified: false }; mem.set(k, JSON.stringify(d)); return { modified: true }; },
    async set(k, d) { mem.set(k, d); return { modified: true }; },
    async delete(k) { mem.delete(k); },
    async list({ prefix }) { return { blobs: [...mem.keys()].filter((k) => k.startsWith(prefix)).map((key) => ({ key })) }; },
  };
}
