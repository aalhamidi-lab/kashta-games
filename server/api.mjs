// سيرفر «ملح اللمّة»: يحفظ حالة كل لعبة في مخزن مفاتيح (D1 على Cloudflare، أو الذاكرة محليًا).
// جوال مدير اللعبة يدير اللعبة، وهذا السيرفر يحفظ الحالة ويستقبل اللاعبين وأجوبتهم.
// التوثيق الكامل: DOCS.md
// المخزن يجي من الغلاف (functions/api/[[path]].js على Cloudflare، أو dev/server.mjs محليًا)
const store = () => globalThis.__kashtaStore;
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const bad = (msg, status = 400) => json({ error: msg }, status);
const okId = (s) => /^[A-Za-z0-9_-]{1,64}$/.test(String(s));
const norm = (v) => String(v || "").trim().replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d));
const pin = () => norm(globalThis.__kashtaPin ?? globalThis.process?.env?.ADMIN_PIN ?? "");
const given = (req) => { try { return norm(decodeURIComponent(req.headers.get("x-pin") || "")); } catch { return ""; } };
const cleanName = (s) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, 30);
const nameKey = (n) => "nm/" + encodeURIComponent(n.toLowerCase());
const sha = async (v) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("kashta:" + v)))].map((b) => b.toString(16).padStart(2, "0")).join("");
// إعدادات كل لعبة (غرفة): مدير اللعبة يغيّرها لغرفته بس
const ROOM_KEYS = ["slots", "cats", "dur", "rtime", "src", "qtime", "qcount", "fcount", "title", "sub", "lvl"];
const okRoom = (r) => /^[A-HJ-NP-Z2-9]{5}$/.test(String(r || ""));
const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const randStr = (n, a = ALPHA) => { const b = crypto.getRandomValues(new Uint8Array(n)); return [...b].map((x) => a[x % a.length]).join(""); };
const GRACE = 1500;
// أسرع إجابة: السؤال يطلع للكل بنفس اللحظة بعد عدّ تنازلي، عشان جوال المدير ما يسبق
const LEAD = 3000;
// توحيد الكتابة العربية للمقارنة: بدون تشكيل، والهمزات والتاء المربوطة والألف المقصورة موحدة، و«ال» في أول الكلمة ما تفرق
const arNorm = (v) => String(v ?? "").replace(/[\u064B-\u065F\u0670\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي")
  .replace(/[^\u0621-\u064A0-9a-zA-Z ]/g, " ").split(/\s+/).filter(Boolean).map((w) => (w.length > 3 && w.startsWith("ال") ? w.slice(2) : w)).join(" ").toLowerCase();
const PUZ = { word: 3, line: 1 }; // عدد المحاولات لكل لاعب في كل سؤال
// الإحصائيات: اليوم بتوقيت السعودية، والمتصل الآن اللي أرسل نبضة آخر دقيقتين
const dayOf = (t) => new Date(t + 3 * 3600e3).toISOString().slice(0, 10);
const mark = (s, key) => s.setJSON(key, 1, { onlyIfNew: true }).catch(() => {});
const ONLINE_MIN = 60e3; // سماحية لتأخر الشبكة
const MAXSEATS = 30;

// حدود حجم الطلبات: المحتوى لمدير التطبيق أكبر، والباقي صغير
const LIMIT = { content: 2_000_000, img: 4_000_000, other: 256_000 };
async function body(req, max = LIMIT.other) {
  try { const t = await req.text(); if (t.length > max) return {}; return JSON.parse(t) || {}; } catch { return {}; }
}
// حد المحاولات: عدّاد لكل جهاز (بصمة الـIP مشفّرة) في نافذة زمنية
const WIN = 15 * 60e3;
async function hits(s, kind, ip, add = 0) {
  const k = "rl/" + kind + "/" + Math.floor(Date.now() / WIN) + "/" + ip;
  const n = ((await s.get(k, { type: "json" })) || 0) + add;
  if (add) await s.setJSON(k, n);
  return n;
}
const MAX_PIN_FAILS = 8, MAX_ROOMS = 15;
const num = (v, lo, hi, d) => { const n = Math.round(+v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
// تنظيف قيم إعدادات الغرفة قبل الحفظ
function cleanCfg(k, v) {
  switch (k) {
    case "slots": return num(v, 2, MAXSEATS, 6);
    case "dur": return num(v, 10, 600, 60);
    case "rtime": return num(v, 5, 120, 10);
    case "qtime": return num(v, 5, 300, 30);
    case "qcount": case "fcount": return num(v, 1, 50, 10);
    case "src": return ["mix", "img", "txt"].includes(v) ? v : "mix";
    case "lvl": return ["all", "1", "2", "3"].includes(String(v)) ? String(v) : "all";
    case "cats": return Array.isArray(v) ? v.slice(0, 100).map((x) => String(x).slice(0, 60)) : [];
    case "title": case "sub": return String(v ?? "").slice(0, 60);
  }
}
async function content(s, req) {
  const c = await s.get("content", { type: "json" });
  if (c) return c;
  try { const u = new URL("/content.json", req.url), A = globalThis.__kashtaAssets; const r = await (A ? A.fetch(u) : fetch(u)); if (r.ok) return await r.json(); } catch {}
  return { slots: 8, topics: [], questions: [], images: [] };
}
const keys = async (s, prefix) => (await s.list({ prefix })).blobs.map((b) => b.key.slice(prefix.length));
const values = async (s, prefix) => {
  const l = await s.list({ prefix });
  return Promise.all(l.blobs.map(async (b) => ({ id: b.key.slice(prefix.length), ...(await s.get(b.key, { type: "json" })) })));
};
const player = (s, rk, pid) => (okId(pid) ? s.get(rk("p/" + pid), { type: "json" }) : null);
const roomCfg = async (s, req, rk) => ({ ...(await content(s, req)), ...((await s.get(rk("cfg"), { type: "json" })) || {}) });

// أوقات النهاية يختمها السيرفر بساعته: جوال المدير يرسل المدة بالثواني (secs) بس.
// السؤال أو الدور نفسه يحتفظ بنهايته الأولى، فما يقدر أحد يمدّها بعدين.
function stamp(g, old, now) {
  const q = g.quiz?.q, oq = old?.quiz?.q;
  if (q?.qid && q.secs != null) q.end = oq?.qid === q.qid && oq.end ? oq.end : now + num(q.secs, 5, 300, 30) * 1000;
  const f = g.fast?.q, of = old?.fast?.q;
  if (f?.rid && f.secs != null) {
    const keep = of?.rid === f.rid && of.end;
    f.go = keep ? of.go || 0 : now + LEAD;
    f.end = keep ? of.end : f.go + num(f.secs, 5, 300, 30) * 1000;
  }
  const z = g.puz?.q, oz = old?.puz?.q;
  if (z?.rid && z.secs != null) {
    const keep = oz?.rid === z.rid && oz.end;
    z.go = keep ? oz.go || 0 : now + LEAD;
    z.end = keep ? oz.end : z.go + num(z.secs, 10, 300, 60) * 1000;
  }
  const t = g.talk, ot = old?.talk, same = !!t?.tid && ot?.tid === t.tid;
  if (t?.tid && t.phase === "talk") t.end = same && ot.phase === "talk" && ot.end ? ot.end : now + num(t.dur, 10, 600, 60) * 1000;
  if (t?.tid && t.phase === "rate") t.rateEnd = same && ot.phase === "rate" && ot.rateEnd ? ot.rateEnd : now + num(t.rtime, 5, 120, 10) * 1000;
  return { q: q && { qid: q.qid, end: q.end }, f: f && { rid: f.rid, go: f.go, end: f.end }, z: z && { rid: z.rid, go: z.go, end: z.end }, t: t && { tid: t.tid, end: t.end, rateEnd: t.rateEnd } };
}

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
      // نفس الجهاز سجّل باسمين بنفس اللحظة: الأول يفوز، والثاني يرجّع مقعده واسمه
      const pr = await s.setJSON(rk("p/" + pid), { name: n, seat: i, manual }, { onlyIfNew: true });
      if (!pr?.modified) {
        await s.delete(rk("seat/" + i));
        await s.delete(rk(nameKey(n)));
        const p = await player(s, rk, pid);
        return [200, { ok: true, name: p?.name, seat: p?.seat }];
      }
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

export default async (req, context, sIn) => {
  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/api\/?/, "");
  const s = sIn || store();
  const m = req.method;
  const now = Date.now();
  const room = String(req.headers.get("x-room") || url.searchParams.get("g") || "").toUpperCase();
  const rk = (k) => "r/" + room + "/" + k;
  const meta = okRoom(room) ? await s.get(rk("meta"), { type: "json" }) : null;
  const noRoom = () => bad("اللعبة مو موجودة. تأكد من الرمز أو ابدأ لعبة جديدة", 404);
  const ipRaw = context?.ip || req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "anon";
  const ip = (await sha("ip:" + ipRaw)).slice(0, 24); // ما نحفظ الـIP نفسه
  const len = +req.headers.get("content-length") || 0;
  if (len > (path === "content" ? LIMIT.content : path === "img" ? LIMIT.img : LIMIT.other)) return bad("الطلب كبير", 413);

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
    if (Math.random() < 0.05) { // تنظيف النبضات وعدّادات المحاولات القديمة
      const l = await s.list({ prefix: "on/" });
      await Promise.all(l.blobs.filter((x) => +x.key.split("/")[1] < b - 2).map((x) => s.delete(x.key)));
      const w = Math.floor(now / WIN), r = await s.list({ prefix: "rl/" });
      await Promise.all(r.blobs.filter((x) => +x.key.split("/")[2] < w - 1).map((x) => s.delete(x.key)));
    }
    return json({ online: ids.size });
  }
  // أي أحد يقدر يبدأ لعبة ويصير مديرها
  if (path === "room" && m === "POST") {
    if ((await hits(s, "room", ip)) >= MAX_ROOMS) return bad("سويت ألعاب كثيرة، جرّب بعد ربع ساعة", 429);
    await hits(s, "room", ip, 1);
    for (let t = 0; t < 5; t++) {
      const code = randStr(5), key = randStr(24, ALPHA + "abcdefghijkmnpqrstuvwxyz");
      const r = await s.setJSON("r/" + code + "/meta", { h: await sha(key), at: now }, { onlyIfNew: true });
      if (r?.modified) {
        await mark(s, "st/" + dayOf(now) + "/r/" + code);
        const c = await content(s, req), cfg = {};
        for (const k of ROOM_KEYS) if (k in c) cfg[k] = cleanCfg(k, c[k]);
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
    const z = g?.puz?.q;
    if (PUZ[g?.mode] && z && okId(z.rid)) {
      out.tried = await keys(s, rk("pd/" + z.rid + "/"));
      out.winner = await s.get(rk("pw/" + z.rid), { type: "json" });
      out.right = (await values(s, rk("pc/" + z.rid + "/"))).sort((a, b) => a.at - b.at).map((x) => x.name);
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
    // المسابقة وأكمل الآية: السؤال يتقفل إذا جاوب الكل إلا واحد، فالمتأخر ما ياخذ شي
    const cap = ["quiz", "verse"].includes(g.mode) && g.devs >= 2 ? g.devs - 1 : 0;
    if (cap) {
      if (await s.get(rk("ans/" + qid + "/" + pid), { type: "json" })) return json({ ok: false });
      let got = false;
      for (let n = 0; n < cap && !got; n++) got = !!(await s.setJSON(rk("qs/" + qid + "/" + n), { pid }, { onlyIfNew: true }))?.modified;
      if (!got) return bad("اتقفل السؤال، سبقوك", 409);
    }
    const r = await s.setJSON(rk("ans/" + qid + "/" + pid), { i, name: p.name, at: now }, { onlyIfNew: true });
    return json({ ok: !!r?.modified });
  }
  if (path === "fast" && m === "POST") {
    const { pid, rid, i } = await body(req);
    if (!okId(rid) || !Number.isInteger(i) || i < 0 || i > 5) return bad("bad input");
    const g = await s.get(rk("game"), { type: "json" });
    const f = g?.fast?.q;
    if (!f || f.rid !== rid || f.done || now > f.end + GRACE) return bad("انتهى الوقت", 409);
    if (f.go && now < f.go) return bad("استنى، السؤال ما بدأ", 409);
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
  // تخمين الكلمة ورتّب البيت: الجواب نص يتقارن بعد التوحيد، وأول صح يفوز
  if (path === "puz" && m === "POST") {
    const { pid, rid, a } = await body(req);
    if (!okId(rid) || typeof a !== "string" || a.length > 300) return bad("bad input");
    const g = await s.get(rk("game"), { type: "json" });
    const z = g?.puz?.q, max = PUZ[g?.mode];
    if (!max || !z || z.rid !== rid || z.done || now > z.end + GRACE) return bad("انتهى الوقت", 409);
    if (z.go && now < z.go) return bad("استنى، السؤال ما بدأ", 409);
    if (g.mode === "word" && (await s.get(rk("pw/" + rid), { type: "json" }))) return bad("سبقك أحد", 409);
    const p = await player(s, rk, pid);
    if (!p) return bad("سجّل اسمك أول", 403);
    if (await s.get(rk("pc/" + rid + "/" + pid), { type: "json" })) return bad("جاوبت صح قبل", 409);
    let n = -1;
    for (let i = 0; i < max; i++) if ((await s.setJSON(rk("pa/" + rid + "/" + pid + "/" + i), { a: a.slice(0, 120), at: now }, { onlyIfNew: true }))?.modified) { n = i; break; }
    if (n < 0) return bad("خلصت محاولاتك", 409);
    const sec = await s.get(rk("sec/" + rid), { type: "json" });
    const correct = !!sec?.a && arNorm(a) === sec.a;
    let won = false;
    if (correct) {
      await s.setJSON(rk("pc/" + rid + "/" + pid), { name: p.name, at: now });
      won = !!(await s.setJSON(rk("pw/" + rid), { pid, name: p.name, at: now }, { onlyIfNew: true }))?.modified;
    }
    if (correct || n === max - 1) await s.setJSON(rk("pd/" + rid + "/" + pid), 1);
    return json({ correct, won, left: correct ? 0 : max - 1 - n, winner: await s.get(rk("pw/" + rid), { type: "json" }) });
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
  if (g0 && (await hits(s, "pin", ip)) >= MAX_PIN_FAILS) return bad("محاولات كثيرة غلط، جرّب بعد ربع ساعة", 429);
  if (need && g0 && g0 === need) role = "admin";
  else if (g0) await hits(s, "pin", ip, 1); // رمز غلط: نحسبه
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
    const { content: c } = await body(req, LIMIT.content);
    if (!c || typeof c !== "object" || !Array.isArray(c.questions)) return bad("bad input");
    await s.setJSON("content", c);
    return json({ ok: true });
  }
  if ((path === "img" || path.startsWith("img/")) && role !== "admin") return adminOnly();
  if (path === "img" && m === "POST") {
    const buf = await req.arrayBuffer();
    if (!buf.byteLength || buf.byteLength > LIMIT.img) return bad("الصورة كبيرة");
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
    for (const k of ROOM_KEYS) if (k in cfg) cur[k] = cleanCfg(k, cfg[k]);
    await s.setJSON(rk("cfg"), cur);
    return json({ ok: true });
  }
  // حفظ الحالة: رقم إصدار متسلسل (rev). اللي يرسل نسخة قديمة ينرفض ويرجع له الحالة الحالية،
  // والكتابة نفسها مشروطة بالـetag عشان طلبين بنفس اللحظة ما يمشون الاثنين.
  if (path === "game" && m === "PUT") {
    const { game, base } = await body(req);
    if (!game || typeof game !== "object" || Array.isArray(game)) return bad("bad input");
    const cur = await s.getWithMetadata(rk("game"), { type: "json" });
    const old = cur?.data || null, rev = old?.rev || 0;
    const conflict = async () => json({ error: "اللعبة تحدّثت من جهاز ثاني", game: await s.get(rk("game"), { type: "json" }) }, 409);
    if (old && base !== rev) return conflict();
    const st = stamp(game, old, now);
    game.rev = rev + 1;
    const r = await s.setJSON(rk("game"), game, cur ? { onlyIfMatch: cur.etag } : { onlyIfNew: true });
    if (!r?.modified) return conflict();
    return json({ ok: true, now, rev: game.rev, stamp: st });
  }
  if (path === "secret" && m === "PUT") {
    const { rid, i, a } = await body(req);
    if (!okId(rid)) return bad("bad input");
    if (typeof a === "string" && a.length <= 300) await s.setJSON(rk("sec/" + rid), { a: arNorm(a) });
    else if (Number.isInteger(i)) await s.setJSON(rk("sec/" + rid), { i });
    else return bad("bad input");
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

