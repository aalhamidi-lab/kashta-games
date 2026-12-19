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
// مدير اللعبة يقدر يغيّر هذي الإعدادات بس
const GM_KEYS = ["slots", "cats", "dur", "rtime", "src", "qtime", "qcount", "fcount"];
const GRACE = 1500; // سماحية لتأخر الشبكة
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
const player = (s, pid) => (okId(pid) ? s.get("p/" + pid, { type: "json" }) : null);

// تسجيل لاعب: الاسم لا يتكرر، والمقاعد محدودة بعدد اللاعبين
async function seat(s, req, pid, name, manual = false) {
  const n = cleanName(name);
  if (!okId(pid) || !n) return [400, { error: "اكتب اسمك" }];
  const mine = await player(s, pid);
  if (mine) return [200, { ok: true, name: mine.name, seat: mine.seat }];
  const slots = Math.min(MAXSEATS, Math.max(1, +(await content(s, req)).slots || 8));
  const nm = await s.setJSON(nameKey(n), { pid }, { onlyIfNew: true });
  if (!nm?.modified) return [409, { error: "الاسم مأخوذ، اكتب اسم ثاني" }];
  for (let i = 0; i < slots; i++) {
    const r = await s.setJSON("seat/" + i, { pid, name: n, manual, at: Date.now() }, { onlyIfNew: true });
    if (r?.modified) {
      await s.setJSON("p/" + pid, { name: n, seat: i, manual });
      return [200, { ok: true, name: n, seat: i }];
    }
  }
  await s.delete(nameKey(n));
  return [409, { error: "اكتمل عدد اللاعبين، تقدر تتفرج" , full: true }];
}
async function unseat(s, pid) {
  const p = await player(s, pid);
  if (!p) return;
  const st = await s.get("seat/" + p.seat, { type: "json" });
  if (st?.pid === pid) await s.delete("seat/" + p.seat);
  const nk = await s.get(nameKey(p.name), { type: "json" });
  if (nk?.pid === pid) await s.delete(nameKey(p.name));
  await s.delete("p/" + pid);
}

export default async (req) => {
  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/api\/?/, "");
  const s = store();
  const m = req.method;
  const now = Date.now();

  if (path.startsWith("img/") && m === "GET") {
    const id = path.slice(4);
    if (!okId(id)) return bad("bad id");
    const b = await s.get("img/" + id, { type: "arrayBuffer" });
    if (!b) return new Response("not found", { status: 404 });
    return new Response(b, { headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=31536000, immutable" } });
  }

  // حالة اللعبة للكل
  if (path === "state" && m === "GET") {
    const g = await s.get("game", { type: "json" });
    const out = { now, game: g, seats: (await keys(s, "seat/")).length, answered: [], tried: [], winner: null, done: false, rated: [] };
    const q = g?.quiz?.q, f = g?.fast?.q, t = g?.talk;
    if (g?.mode === "quiz" && q && okId(q.qid)) out.answered = await keys(s, "ans/" + q.qid + "/");
    if (g?.mode === "fast" && f && okId(f.rid)) {
      out.tried = await keys(s, "fa/" + f.rid + "/");
      out.winner = await s.get("fw/" + f.rid, { type: "json" });
    }
    if (g?.mode === "talk" && t && okId(t.tid)) {
      if (t.phase === "talk") out.done = !!(await s.get("td/" + t.tid, { type: "json" }));
      if (t.phase === "rate") out.rated = await keys(s, "rt/" + t.tid + "/");
    }
    const me = url.searchParams.get("pid");
    if (me && okId(me)) out.me = await player(s, me);
    if (!g) out.slots = (await content(s, req)).slots || 8;
    return json(out);
  }

  // اللاعبين
  if (path === "join" && m === "POST") {
    const { pid, name } = await body(req);
    const [st, out] = await seat(s, req, pid, name);
    return json(out, st);
  }
  if (path === "answer" && m === "POST") {
    const { pid, qid, i } = await body(req);
    if (!okId(qid) || !Number.isInteger(i) || i < 0 || i > 5) return bad("bad input");
    const g = await s.get("game", { type: "json" });
    const q = g?.quiz?.q;
    if (!q || q.qid !== qid || q.rev || now > q.end + GRACE) return bad("انتهى الوقت", 409);
    const p = await player(s, pid);
    if (!p) return bad("سجّل اسمك أول", 403);
    const r = await s.setJSON("ans/" + qid + "/" + pid, { i, name: p.name, at: now }, { onlyIfNew: true });
    return json({ ok: !!r?.modified });
  }
  if (path === "fast" && m === "POST") {
    const { pid, rid, i } = await body(req);
    if (!okId(rid) || !Number.isInteger(i) || i < 0 || i > 5) return bad("bad input");
    const g = await s.get("game", { type: "json" });
    const f = g?.fast?.q;
    if (!f || f.rid !== rid || f.done || now > f.end + GRACE) return bad("انتهى الوقت", 409);
    const p = await player(s, pid);
    if (!p) return bad("سجّل اسمك أول", 403);
    const first = await s.setJSON("fa/" + rid + "/" + pid, { i, name: p.name, at: now }, { onlyIfNew: true });
    if (!first?.modified) return bad("جاوبت قبل", 409);
    const sec = await s.get("sec/" + rid, { type: "json" });
    const correct = !!sec && sec.i === i;
    let won = false;
    if (correct) won = !!(await s.setJSON("fw/" + rid, { pid, name: p.name, at: now }, { onlyIfNew: true }))?.modified;
    return json({ correct, won, winner: await s.get("fw/" + rid, { type: "json" }) });
  }
  if (path === "done" && m === "POST") {
    const { pid, tid } = await body(req);
    const g = await s.get("game", { type: "json" });
    const t = g?.talk;
    const p = await player(s, pid);
    if (!t || t.tid !== tid || t.phase !== "talk" || !p || p.name !== t.name) return bad("ما هو دورك", 409);
    await s.setJSON("td/" + tid, { at: now });
    return json({ ok: true });
  }
  if (path === "rate" && m === "POST") {
    const { pid, tid, v } = await body(req);
    if (!Number.isInteger(v) || v < 0 || v > 10) return bad("bad input");
    const g = await s.get("game", { type: "json" });
    const t = g?.talk;
    if (!t || t.tid !== tid || t.phase !== "rate" || now > t.rateEnd + GRACE) return bad("انتهى وقت التقييم", 409);
    const p = await player(s, pid);
    if (!p) return bad("سجّل اسمك أول", 403);
    if (p.name === t.name) return bad("ما تقيّم نفسك", 409);
    await s.setJSON("rt/" + tid + "/" + pid, { v, name: p.name, at: now });
    return json({ ok: true });
  }

  // المضيف: يحتاج الرمز السري. مدير التطبيق (ADMIN_PIN) أو مدير اللعبة (رمز يحطه مدير التطبيق)
  const need = pin();
  if (!need) return bad("ADMIN_PIN غير مضبوط في إعدادات Netlify", 503);
  const g0 = given(req);
  let role = null;
  if (g0 && g0 === need) role = "admin";
  else if (g0) { const gm = await s.get("gmpin", { type: "json" }); if (gm?.h && gm.h === (await sha(g0))) role = "gm"; }
  if (!role) return bad("الرمز غلط", 401);
  const adminOnly = () => bad("هذي للمدير بس", 403);

  if (path === "host" && m === "GET") {
    const seats = (await values(s, "seat/")).sort((a, b) => +a.id - +b.id);
    const out = { now, role, content: await content(s, req), game: await s.get("game", { type: "json" }), seats, legacy: await values(s, "p/") };
    if (role === "admin") out.gmSet = !!(await s.get("gmpin", { type: "json" }));
    const qid = url.searchParams.get("qid"), tid = url.searchParams.get("tid");
    if (qid && okId(qid)) out.answers = await values(s, "ans/" + qid + "/");
    if (tid && okId(tid)) out.ratings = await values(s, "rt/" + tid + "/");
    return json(out);
  }
  if (path === "game" && m === "PUT") {
    const { game } = await body(req);
    if (!game || typeof game !== "object") return bad("bad input");
    await s.setJSON("game", game);
    return json({ ok: true, now: Date.now() });
  }
  if (path === "secret" && m === "PUT") {
    const { rid, i } = await body(req);
    if (!okId(rid) || !Number.isInteger(i)) return bad("bad input");
    await s.setJSON("sec/" + rid, { i });
    return json({ ok: true });
  }
  if (path === "content" && m === "PUT") {
    const { content: c } = await body(req);
    if (!c || typeof c !== "object" || !Array.isArray(c.questions)) return bad("bad input");
    if (role === "gm") {
      const cur = await content(s, req);
      for (const k of GM_KEYS) if (k in c) cur[k] = c[k];
      await s.setJSON("content", cur);
      return json({ ok: true });
    }
    await s.setJSON("content", c);
    return json({ ok: true });
  }
  if (path === "manual" && m === "POST") {
    const { name } = await body(req);
    const [st, out] = await seat(s, req, "m-" + Date.now().toString(36), name, true);
    return json(out, st);
  }
  if (path === "kick" && m === "POST") {
    const { pid } = await body(req);
    if (!okId(pid)) return bad("bad input");
    await unseat(s, pid);
    return json({ ok: true });
  }
  if (path === "players" && m === "DELETE") {
    for (const pre of ["p/", "pn/", "nm/", "seat/"]) { const l = await s.list({ prefix: pre }); await Promise.all(l.blobs.map((b) => s.delete(b.key))); }
    return json({ ok: true });
  }
  if (path === "gm" && m === "PUT") {
    if (role !== "admin") return adminOnly();
    const v = norm((await body(req)).pin);
    if (!v) { await s.delete("gmpin"); return json({ ok: true, set: false }); }
    if (v.length < 4) return bad("الرمز لازم ٤ أرقام أو حروف على الأقل");
    if (v === need) return bad("لا تحط نفس رمز مدير التطبيق");
    await s.setJSON("gmpin", { h: await sha(v) });
    return json({ ok: true, set: true });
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
  if (path === "check") return json({ ok: true, role });
  return bad("not found", 404);
};

export const config = { path: "/api/*" };
