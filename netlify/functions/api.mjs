// سيرفر كشتة خريم على Netlify: يحفظ حالة اللعبة في Netlify Blobs.
// جوال المضيف يدير اللعبة، وهذا السيرفر يحفظ الحالة ويستقبل اللاعبين وأجوبتهم.
import { getStore } from "@netlify/blobs";

const store = () => globalThis.__kashtaStore || getStore({ name: "kashta", consistency: "strong" });
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const bad = (msg, status = 400) => json({ error: msg }, status);
const okId = (s) => /^[A-Za-z0-9_-]{1,64}$/.test(String(s));
const norm = (v) => String(v || "").trim().replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d));
const pin = () => norm(globalThis.Netlify?.env?.get?.("ADMIN_PIN") ?? process.env.ADMIN_PIN ?? "");
const given = (req) => { try { return norm(decodeURIComponent(req.headers.get("x-pin") || "")); } catch { return ""; } };
const cleanName = (s) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, 30);
const nameKey = (n) => "nm/" + encodeURIComponent(n.toLowerCase());
const sha = async (v) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("kashta:" + v)))].map((b) => b.toString(16).padStart(2, "0")).join("");
// إعدادات كل لعبة (غرفة): مدير اللعبة يغيّرها لغرفته بس
const ROOM_KEYS = ["slots", "cats", "dur", "rtime", "src", "qtime", "qcount", "fcount", "title", "sub"];
const okRoom = (r) => /^[A-HJ-NP-Z2-9]{5}$/.test(String(r || ""));
const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const randStr = (n, a = ALPHA) => { const b = crypto.getRandomValues(new Uint8Array(n)); return [...b].map((x) => a[x % a.length]).join(""); };
const GRACE = 1500;
// الإحصائيات: اليوم بتوقيت السعودية، والمتصل الآن اللي أرسل نبضة آخر دقيقتين
const dayOf = (t) => new Date(t + 3 * 3600e3).toISOString().slice(0, 10);
const mark = (s, key) => s.setJSON(key, 1, { onlyIfNew: true }).catch(() => {});
const ONLINE_MIN = 60e3; // سماحية لتأخر الشبكة
const MAXSEATS = 30;

async function body(req) { try { return await req.json(); } catch { return {}; } }
async function content(s, req) {
  const c = await s.get("content", { type: "json" });
  if (c) return c;
  try { const r = await fetch(new URL("/content.json", req.url)); if (r.ok) return await r.json(); } catch {}
  return { slots: 8, topics: [], questions: [], images: [] };
}
const keys = async (s, prefix) => (await s.list({ prefix })).blobs.map((b) => b.key.slice(prefix.length));
const values = async (s, prefix) => {
  const l = await s.list({ prefix });
  return Promise.all(l.blobs.map(async (b) => ({ id: b.key.slice(prefix.length), ...(await s.get(b.key, { type: "json" })) })));
};
const player = (s, rk, pid) => (okId(pid) ? s.get(rk("p/" + pid), { type: "json" }) : null);
const roomCfg = async (s, req, rk) => ({ ...(await content(s, req)), ...((await s.get(rk("cfg"), { type: "json" })) || {}) });

// تسجيل لاعب: الاسم لا يتكرر، والمقاعد محدودة بعدد اللاعبين
async function seat(s, req, rk, pid, name, manual = false) {
  const n = cleanName(name);
  if (!okId(pid) || !n) return [400, { error: "اكتب اسمك" }];
  const mine = await player(s, rk, pid);
  if (mine) return [200, { ok: true, name: mine.name, seat: mine.seat }];
  const slots = Math.min(MAXSEATS, Math.max(1, +(await roomCfg(s, req, rk)).slots || 8));
  const nm = await s.setJSON(rk(nameKey(n)), { pid }, { onlyIfNew: true });
  if (!nm?.modified) return [409, { error: "الاسم مأخوذ، اكتب اسم ثاني" }];
  for (let i = 0; i < slots; i++) {
    const r = await s.setJSON(rk("seat/" + i), { pid, name: n, manual, at: Date.now() }, { onlyIfNew: true });
    if (r?.modified) {
      await s.setJSON(rk("p/" + pid), { name: n, seat: i, manual });
      if (!manual) await mark(s, "st/" + dayOf(Date.now()) + "/j/" + rk(pid).replace(/\//g, "_"));
      return [200, { ok: true, name: n, seat: i }];
    }
  }
  await s.delete(rk(nameKey(n)));
  return [409, { error: "اكتمل عدد اللاعبين، تقدر تتفرج" , full: true }];
}
async function unseat(s, rk, pid) {
  const p = await player(s, rk, pid);
  if (!p) return;
  const st = await s.get(rk("seat/" + p.seat), { type: "json" });
  if (st?.pid === pid) await s.delete(rk("seat/" + p.seat));
  const nk = await s.get(rk(nameKey(p.name)), { type: "json" });
  if (nk?.pid === pid) await s.delete(rk(nameKey(p.name)));
  await s.delete(rk("p/" + pid));
}

export default async (req) => {
  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/api\/?/, "");
  const s = store();
  const m = req.method;
  const now = Date.now();
  const room = String(req.headers.get("x-room") || url.searchParams.get("g") || "").toUpperCase();
  const rk = (k) => "r/" + room + "/" + k;
  const meta = okRoom(room) ? await s.get(rk("meta"), { type: "json" }) : null;
  const noRoom = () => bad("اللعبة مو موجودة. تأكد من الرمز أو ابدأ لعبة جديدة", 404);

  const pidQ = url.searchParams.get("pid");
  if (path === "ping") {
    if (pidQ && okId(pidQ)) await mark(s, "st/" + dayOf(now) + "/v/" + pidQ);
    const c = await s.get("content", { type: "json" });
    return json({ now, title: c?.title, sub: c?.sub });
  }
  // نبضة كل ٣٠ ثانية من كل صفحة مفتوحة، وترجع عدد المتصلين الآن
  if (path === "hb" && m === "POST") {
    const { pid } = await body(req);
    const b = Math.floor(now / ONLINE_MIN);
    if (okId(pid)) await s.setJSON("on/" + b + "/" + pid, 1);
    const ids = new Set();
    for (const x of [b, b - 1]) (await keys(s, "on/" + x + "/")).forEach((k) => ids.add(k));
    if (Math.random() < 0.05) { // تنظيف النبضات القديمة
      const l = await s.list({ prefix: "on/" });
      await Promise.all(l.blobs.filter((x) => +x.key.split("/")[1] < b - 2).map((x) => s.delete(x.key)));
    }
    return json({ online: ids.size });
  }
  // أي أحد يقدر يبدأ لعبة ويصير مديرها
  if (path === "room" && m === "POST") {
    for (let t = 0; t < 5; t++) {
      const code = randStr(5), key = randStr(24, ALPHA + "abcdefghijkmnpqrstuvwxyz");
      const r = await s.setJSON("r/" + code + "/meta", { h: await sha(key), at: now }, { onlyIfNew: true });
      if (r?.modified) {
        await mark(s, "st/" + dayOf(now) + "/r/" + code);
        const c = await content(s, req), cfg = {};
        for (const k of ROOM_KEYS) if (k in c) cfg[k] = c[k];
        await s.setJSON("r/" + code + "/cfg", cfg);
        return json({ code, key });
      }
    }
    return bad("حاول مرة ثانية", 500);
  }

  if (path.startsWith("img/") && m === "GET") {
    const id = path.slice(4);
    if (!okId(id)) return bad("bad id");
    const b = await s.get("img/" + id, { type: "arrayBuffer" });
    if (!b) return new Response("not found", { status: 404 });
    return new Response(b, { headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=31536000, immutable" } });
  }

  // حالة اللعبة للكل
  if (path === "state" && m === "GET") {
    if (!meta) return noRoom();
    const g = await s.get(rk("game"), { type: "json" });
    const out = { now, game: g, seats: (await keys(s, rk("seat/"))).length, answered: [], tried: [], winner: null, done: false, rated: [] };
    const q = g?.quiz?.q, f = g?.fast?.q, t = g?.talk;
    if (["quiz", "verse", "poll"].includes(g?.mode) && q && okId(q.qid)) out.answered = await keys(s, rk("ans/" + q.qid + "/"));
    if (g?.mode === "fast" && f && okId(f.rid)) {
      out.tried = await keys(s, rk("fa/" + f.rid + "/"));
      out.winner = await s.get(rk("fw/" + f.rid), { type: "json" });
    }
    if (["talk", "story", "wisdom", "kind"].includes(g?.mode) && t && okId(t.tid)) {
      if (t.phase === "talk") out.done = !!(await s.get(rk("td/" + t.tid), { type: "json" }));
      if (t.phase === "rate") out.rated = await keys(s, rk("rt/" + t.tid + "/"));
    }
    const me = url.searchParams.get("pid");
    if (me && okId(me)) out.me = await player(s, rk, me);
    if (!g) { const c = await roomCfg(s, req, rk); out.slots = c.slots || 8; out.title = c.title; out.sub = c.sub; }
    return json(out);
  }

  // اللاعبين
  if (["join", "answer", "fast", "done", "rate"].includes(path) && !meta) return noRoom();
  if (path === "join" && m === "POST") {
    const { pid, name } = await body(req);
    const [st, out] = await seat(s, req, rk, pid, name);
    return json(out, st);
  }
  if (path === "answer" && m === "POST") {
    const { pid, qid, i } = await body(req);
    if (!okId(qid) || !Number.isInteger(i) || i < 0 || i > 5) return bad("bad input");
    const g = await s.get(rk("game"), { type: "json" });
    const q = g?.quiz?.q;
    if (!q || q.qid !== qid || q.rev || now > q.end + GRACE) return bad("انتهى الوقت", 409);
    const p = await player(s, rk, pid);
    if (!p) return bad("سجّل اسمك أول", 403);
    const r = await s.setJSON(rk("ans/" + qid + "/" + pid), { i, name: p.name, at: now }, { onlyIfNew: true });
    return json({ ok: !!r?.modified });
  }
  if (path === "fast" && m === "POST") {
    const { pid, rid, i } = await body(req);
    if (!okId(rid) || !Number.isInteger(i) || i < 0 || i > 5) return bad("bad input");
    const g = await s.get(rk("game"), { type: "json" });
    const f = g?.fast?.q;
    if (!f || f.rid !== rid || f.done || now > f.end + GRACE) return bad("انتهى الوقت", 409);
    const p = await player(s, rk, pid);
    if (!p) return bad("سجّل اسمك أول", 403);
    const first = await s.setJSON(rk("fa/" + rid + "/" + pid), { i, name: p.name, at: now }, { onlyIfNew: true });
    if (!first?.modified) return bad("جاوبت قبل", 409);
    const sec = await s.get(rk("sec/" + rid), { type: "json" });
    const correct = !!sec && sec.i === i;
    let won = false;
    if (correct) won = !!(await s.setJSON(rk("fw/" + rid), { pid, name: p.name, at: now }, { onlyIfNew: true }))?.modified;
    return json({ correct, won, winner: await s.get(rk("fw/" + rid), { type: "json" }) });
  }
  if (path === "done" && m === "POST") {
    const { pid, tid } = await body(req);
    const g = await s.get(rk("game"), { type: "json" });
    const t = g?.talk;
    const p = await player(s, rk, pid);
    if (!t || t.tid !== tid || t.phase !== "talk" || !p || p.name !== t.name) return bad("ما هو دورك", 409);
    await s.setJSON(rk("td/" + tid), { at: now });
    return json({ ok: true });
  }
  if (path === "rate" && m === "POST") {
    const { pid, tid, v } = await body(req);
    if (!Number.isInteger(v) || v < 0 || v > 10) return bad("bad input");
    const g = await s.get(rk("game"), { type: "json" });
    const t = g?.talk;
    if (!t || t.tid !== tid || t.phase !== "rate" || now > t.rateEnd + GRACE) return bad("انتهى وقت التقييم", 409);
    const p = await player(s, rk, pid);
    if (!p) return bad("سجّل اسمك أول", 403);
    if (p.name === t.name) return bad("ما تقيّم نفسك", 409);
    await s.setJSON(rk("rt/" + tid + "/" + pid), { v, name: p.name, at: now });
    return json({ ok: true });
  }

  // الصلاحيات: مدير التطبيق بالرمز السري ADMIN_PIN، ومدير اللعبة بمفتاح غرفته
  const need = pin();
  const g0 = given(req);
  let role = null;
  if (need && g0 && g0 === need) role = "admin";
  else if (meta) { const k = req.headers.get("x-key"); if (k && meta.h === (await sha(k.slice(0, 64)))) role = "host"; }
  if (!role) return bad(g0 ? "الرمز غلط" : "ما عندك صلاحية", 401);
  const inRoom = !!meta;
  const adminOnly = () => bad("هذي لمدير التطبيق بس", 403);

  if (path === "host" && m === "GET") {
    const out = { now, role, content: await content(s, req) };
    if (inRoom) {
      out.cfg = (await s.get(rk("cfg"), { type: "json" })) || {};
      out.game = await s.get(rk("game"), { type: "json" });
      out.seats = (await values(s, rk("seat/"))).sort((a, b) => +a.id - +b.id);
      const qid = url.searchParams.get("qid"), tid = url.searchParams.get("tid");
      if (qid && okId(qid)) out.answers = await values(s, rk("ans/" + qid + "/"));
      if (tid && okId(tid)) out.ratings = await values(s, rk("rt/" + tid + "/"));
    }
    return json(out);
  }
  if (path === "check") return json({ ok: true, role });
  if (path === "stats" && m === "GET") {
    if (role !== "admin") return bad("هذي لمدير التطبيق بس", 403);
    const days = Math.min(31, Math.max(1, +url.searchParams.get("days") || 14)), out = [];
    for (let i = 0; i < days; i++) {
      const d = dayOf(now - i * 864e5), n = async (k) => (await s.list({ prefix: "st/" + d + "/" + k + "/" })).blobs.length;
      const [v, r, j] = await Promise.all([n("v"), n("r"), n("j")]);
      out.push({ d, v, r, j });
    }
    const b = Math.floor(now / ONLINE_MIN), ids = new Set();
    for (const x of [b, b - 1]) (await keys(s, "on/" + x + "/")).forEach((k) => ids.add(k));
    return json({ online: ids.size, days: out });
  }
  if (path === "content" && m === "PUT") {
    if (role !== "admin") return adminOnly();
    const { content: c } = await body(req);
    if (!c || typeof c !== "object" || !Array.isArray(c.questions)) return bad("bad input");
    await s.setJSON("content", c);
    return json({ ok: true });
  }
  if ((path === "img" || path.startsWith("img/")) && role !== "admin") return adminOnly();
  if (path === "img" && m === "POST") {
    const buf = await req.arrayBuffer();
    if (!buf.byteLength || buf.byteLength > 4_000_000) return bad("الصورة كبيرة");
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    await s.set("img/" + id, buf);
    return json({ id });
  }
  if (path.startsWith("img/") && m === "DELETE") {
    const id = path.slice(4);
    if (!okId(id)) return bad("bad id");
    await s.delete("img/" + id);
    return json({ ok: true });
  }

  // عمليات اللعبة: لازم تكون داخل غرفة
  if (!inRoom) return noRoom();
  if (path === "cfg" && m === "PUT") {
    const { cfg } = await body(req);
    if (!cfg || typeof cfg !== "object") return bad("bad input");
    const cur = (await s.get(rk("cfg"), { type: "json" })) || {};
    for (const k of ROOM_KEYS) if (k in cfg) cur[k] = k === "title" || k === "sub" ? String(cfg[k] ?? "").slice(0, 60) : cfg[k];
    await s.setJSON(rk("cfg"), cur);
    return json({ ok: true });
  }
  if (path === "game" && m === "PUT") {
    const { game } = await body(req);
    if (!game || typeof game !== "object") return bad("bad input");
    await s.setJSON(rk("game"), game);
    return json({ ok: true, now: Date.now() });
  }
  if (path === "secret" && m === "PUT") {
    const { rid, i } = await body(req);
    if (!okId(rid) || !Number.isInteger(i)) return bad("bad input");
    await s.setJSON(rk("sec/" + rid), { i });
    return json({ ok: true });
  }
  if (path === "manual" && m === "POST") {
    const { name } = await body(req);
    const [st, out] = await seat(s, req, rk, "m-" + Date.now().toString(36), name, true);
    return json(out, st);
  }
  if (path === "kick" && m === "POST") {
    const { pid } = await body(req);
    if (!okId(pid)) return bad("bad input");
    await unseat(s, rk, pid);
    return json({ ok: true });
  }
  if (path === "players" && m === "DELETE") {
    for (const pre of ["p/", "nm/", "seat/"]) { const l = await s.list({ prefix: rk(pre) }); await Promise.all(l.blobs.map((b) => s.delete(b.key))); }
    return json({ ok: true });
  }
  return bad("not found", 404);
};

export const config = { path: "/api/*" };
