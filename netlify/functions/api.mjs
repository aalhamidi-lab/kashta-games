// سيرفر ألعاب الكشتة على Netlify: يحفظ حالة اللعبة في Netlify Blobs
import { getStore } from "@netlify/blobs";

const store = () => globalThis.__kashtaStore || getStore({ name: "kashta", consistency: "strong" });
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const bad = (msg, status = 400) => json({ error: msg }, status);
const clean = (s, n = 60) => String(s ?? "").trim().slice(0, n);
const okId = (s) => /^[A-Za-z0-9_-]{1,64}$/.test(String(s));
const norm = (v) => String(v || "").trim().replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d));
const pin = () => norm(globalThis.Netlify?.env?.get?.("ADMIN_PIN") ?? process.env.ADMIN_PIN ?? "");
const given = (req) => { try { return norm(decodeURIComponent(req.headers.get("x-pin") || "")); } catch { return ""; } };

async function body(req) { try { return await req.json(); } catch { return {}; } }
async function content(s, req) {
  const c = await s.get("content", { type: "json" });
  if (c) return c;
  try { const r = await fetch(new URL("/content.json", req.url)); if (r.ok) return await r.json(); } catch {}
  return { roster: [], dur: 60, src: "mix", cats: [], topics: [], questions: [], images: [] };
}

export default async (req) => {
  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/api\/?/, "");
  const s = store();
  const m = req.method;

  // صورة
  if (path.startsWith("img/") && m === "GET") {
    const id = path.slice(4);
    if (!okId(id)) return bad("bad id");
    const b = await s.get("img/" + id, { type: "arrayBuffer" });
    if (!b) return new Response("not found", { status: 404 });
    return new Response(b, { headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=31536000, immutable" } });
  }

  // حالة اللعبة للكل
  if (path === "state" && m === "GET") {
    const g = (await s.get("game", { type: "json" })) || null;
    const out = { now: Date.now(), game: g, answered: [], buzz: null };
    if (g?.mode === "quiz" && g.quiz && okId(g.quiz.qid)) {
      const l = await s.list({ prefix: "ans/" + g.quiz.qid + "/" });
      out.answered = l.blobs.map((b) => b.key.split("/").pop());
    }
    if (g?.mode === "fast" && g.fast && okId(g.fast.rid)) out.buzz = await s.get("buzz/" + g.fast.rid, { type: "json" });
    if (!g) { const c = await content(s, req); out.roster = c.roster; }
    return json(out);
  }

  // اللاعبين
  if (path === "join" && m === "POST") {
    const { pid, name } = await body(req);
    if (!okId(pid) || !clean(name)) return bad("bad input");
    await s.setJSON("p/" + pid, { name: clean(name) });
    return json({ ok: true });
  }
  if (path === "answer" && m === "POST") {
    const { pid, qid, i } = await body(req);
    if (!okId(pid) || !okId(qid) || !Number.isInteger(i) || i < 0 || i > 5) return bad("bad input");
    const g = await s.get("game", { type: "json" });
    if (!g?.quiz || g.quiz.qid !== qid || g.quiz.rev) return bad("closed", 409);
    const p = await s.get("p/" + pid, { type: "json" });
    if (!p) return bad("join first", 403);
    await s.setJSON("ans/" + qid + "/" + pid, { i, name: p.name, at: Date.now() });
    return json({ ok: true });
  }
  if (path === "buzz" && m === "POST") {
    const { pid, rid } = await body(req);
    if (!okId(pid) || !okId(rid)) return bad("bad input");
    const g = await s.get("game", { type: "json" });
    const f = g?.fast;
    if (!f || f.rid !== rid || !f.open) return bad("closed", 409);
    const p = await s.get("p/" + pid, { type: "json" });
    if (!p) return bad("join first", 403);
    if ((f.locked || []).includes(p.name)) return bad("locked", 409);
    const r = await s.setJSON("buzz/" + rid, { pid, name: p.name, at: Date.now() }, { onlyIfNew: true });
    const cur = await s.get("buzz/" + rid, { type: "json" });
    return json({ won: !!r?.modified && cur?.pid === pid, buzz: cur });
  }

  // المضيف: يحتاج الرمز السري
  if (path === "content" && m === "GET") return json(await publicContent(s, req));
  const need = pin();
  if (!need) return bad("ADMIN_PIN غير مضبوط في إعدادات Netlify", 503);
  if (given(req) !== need) return bad("الرمز غلط", 401);

  if (path === "host" && m === "GET") {
    const c = await content(s, req);
    const g = await s.get("game", { type: "json" });
    const pl = await s.list({ prefix: "p/" });
    const players = await Promise.all(pl.blobs.map(async (b) => ({ pid: b.key.slice(2), ...(await s.get(b.key, { type: "json" })) })));
    let answers = [];
    const qid = url.searchParams.get("qid");
    if (qid && okId(qid)) {
      const l = await s.list({ prefix: "ans/" + qid + "/" });
      answers = await Promise.all(l.blobs.map(async (b) => ({ pid: b.key.split("/").pop(), ...(await s.get(b.key, { type: "json" })) })));
    }
    return json({ now: Date.now(), content: c, game: g, players, answers });
  }
  if (path === "game" && m === "PUT") {
    const { game } = await body(req);
    if (!game || typeof game !== "object") return bad("bad input");
    await s.setJSON("game", game);
    return json({ ok: true, now: Date.now() });
  }
  if (path === "content" && m === "PUT") {
    const { content: c } = await body(req);
    if (!c || typeof c !== "object" || !Array.isArray(c.questions)) return bad("bad input");
    await s.setJSON("content", c);
    return json({ ok: true });
  }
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
  if (path === "players" && m === "DELETE") {
    const pl = await s.list({ prefix: "p/" });
    await Promise.all(pl.blobs.map((b) => s.delete(b.key)));
    return json({ ok: true });
  }
  if (path === "check") return json({ ok: true });
  return bad("not found", 404);
};

async function publicContent(s, req) {
  const c = await content(s, req);
  return { roster: c.roster || [] };
}

export const config = { path: "/api/*" };
