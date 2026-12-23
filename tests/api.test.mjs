// اختبارات السيرفر: npm test (ما تحتاج Netlify ولا إنترنت)
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { memStore } from "../dev/memstore.mjs";
import { cleanup } from "../server/cleanup.mjs";

process.env.ADMIN_PIN = "4321";
const store = memStore();
globalThis.__kashtaStore = store;
await store.setJSON("content", JSON.parse(fs.readFileSync(new URL("../public/content.json", import.meta.url), "utf8")));
const { default: handler } = await import("../server/api.mjs");

let ipN = 0;
async function call(path, { method = "GET", body, room, key, pin, ip = "1.1.1.1" } = {}) {
  const h = {};
  if (body !== undefined) h["content-type"] = "application/json";
  if (room) h["x-room"] = room;
  if (key) h["x-key"] = key;
  if (pin) h["x-pin"] = encodeURIComponent(pin);
  const data = body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body);
  if (data) h["content-length"] = String(Buffer.byteLength(data));
  const r = await handler(new Request("http://t/api/" + path, { method, headers: h, body: data }), { ip });
  return { status: r.status, data: await r.json().catch(() => null) };
}
const newRoom = async () => (await call("room", { method: "POST", ip: "room-" + ipN++ })).data;
const join = (room, pid, name) => call("join", { method: "POST", room, body: { pid, name } });
// يحفظ الحالة على آخر إصدار (مثل ما يسوي جوال المدير)
const put = async (room, key, game) => {
  const cur = (await call("host", { room, key })).data?.game;
  return call("game", { method: "PUT", room, key, body: { game, base: cur?.rev || 0 } });
};

test("إنشاء لعبة، ورمز غلط يرجع 404", async () => {
  const r = await newRoom();
  assert.match(r.code, /^[A-HJ-NP-Z2-9]{5}$/);
  assert.equal(r.key.length, 24);
  assert.equal((await call("state", { room: r.code })).status, 200);
  assert.equal((await call("state", { room: "AAAAA" })).status, 404);
});

test("الأسماء ما تتكرر، والمقاعد محدودة، والجهاز يحتفظ باسمه", async () => {
  const { code, key } = await newRoom();
  await call("cfg", { method: "PUT", room: code, key, body: { cfg: { slots: 2 } } }); // أقل شي ٣
  assert.equal((await call("cfg", { room: code, key })).data.cfg?.slots ?? 3, 3);
  assert.equal((await join(code, "p1", "أحمد")).status, 200);
  assert.equal((await join(code, "p2", "أحمد")).status, 409, "نفس الاسم من جهاز ثاني");
  assert.equal((await join(code, "p1", "اسم ثاني")).data.name, "أحمد", "الجهاز نفسه يرجع اسمه");
  assert.equal((await join(code, "p2", "خالد")).status, 200);
  assert.equal((await join(code, "p4", "فهد")).status, 200);
  const full = await join(code, "p3", "سعد");
  assert.equal(full.status, 409);
  assert.equal(full.data.full, true);
});

test("الصلاحيات: مدير اللعبة غير مدير التطبيق", async () => {
  const a = await newRoom(), b = await newRoom();
  assert.equal((await call("host", { room: a.code, key: "wrong-key" })).status, 401);
  assert.equal((await call("host", { room: a.code, key: b.key })).status, 401, "مفتاح لعبة ثانية");
  assert.equal((await call("host", { room: a.code, key: a.key })).data.role, "host");
  assert.equal((await call("content", { method: "PUT", room: a.code, key: a.key, body: { content: { questions: [] } } })).status, 403);
  assert.equal((await call("stats", { room: a.code, key: a.key })).status, 403);
  assert.equal((await call("img", { method: "POST", room: a.code, key: a.key, body: "x" })).status, 403);
  assert.equal((await call("stats", { pin: "٤٣٢١" })).status, 200, "الأرقام العربية تنقبل");
  assert.equal((await call("game", { method: "PUT", pin: "4321", body: { game: {} } })).status, 404, "بدون غرفة ما فيه لعبة");
});

test("قفل الرمز السري بعد محاولات غلط كثيرة", async () => {
  for (let i = 0; i < 8; i++) assert.equal((await call("check", { pin: "0000", ip: "attacker" })).status, 401);
  assert.equal((await call("check", { pin: "4321", ip: "attacker" })).status, 429, "حتى الرمز الصح ينقفل وقت القفل");
  assert.equal((await call("check", { pin: "4321", ip: "someone-else" })).status, 200, "جهاز ثاني ما يتأثر");
});

test("حد إنشاء الألعاب من جهاز واحد", async () => {
  for (let i = 0; i < 15; i++) assert.equal((await call("room", { method: "POST", ip: "spammer" })).status, 200);
  assert.equal((await call("room", { method: "POST", ip: "spammer" })).status, 429);
});

test("إعدادات الغرفة تنضبط، والطلبات الكبيرة تنرفض", async () => {
  const { code, key } = await newRoom();
  await call("cfg", { method: "PUT", room: code, key, body: { cfg: { slots: 1000, qtime: -5, src: "x", title: "ع".repeat(200), evil: 1 } } });
  const cfg = (await call("host", { room: code, key })).data.cfg;
  assert.equal(cfg.slots, 30);
  assert.equal(cfg.qtime, 5);
  assert.equal(cfg.src, "mix");
  assert.equal(cfg.title.length, 60);
  assert.equal(cfg.evil, undefined);
  assert.equal((await put(code, key, { big: "x".repeat(300_000) })).status, 413);
});

test("المسابقة: جواب واحد لكل لاعب، وبعد الوقت ينرفض", async () => {
  const { code, key } = await newRoom();
  await join(code, "p1", "أحمد");
  await put(code, key, { mode: "quiz", quiz: { q: { qid: "q1", end: Date.now() + 30e3, rev: false } } });
  assert.equal((await call("answer", { method: "POST", room: code, body: { pid: "p1", qid: "q1", i: 2 } })).data.ok, true);
  assert.equal((await call("answer", { method: "POST", room: code, body: { pid: "p1", qid: "q1", i: 0 } })).data.ok, false, "الجواب الثاني ما ينحسب");
  assert.equal((await call("answer", { method: "POST", room: code, body: { pid: "zz", qid: "q1", i: 0 } })).status, 403, "مو مسجّل");
  assert.deepEqual((await call("state", { room: code })).data.answered, ["p1"]);
  const ans = (await call("host?qid=q1", { room: code, key })).data.answers;
  assert.equal(ans[0].i, 2);
  await put(code, key, { mode: "quiz", quiz: { q: { qid: "q2", end: Date.now() - 5e3, rev: false } } });
  assert.equal((await call("answer", { method: "POST", room: code, body: { pid: "p1", qid: "q2", i: 1 } })).status, 409);
});

test("أسرع إجابة: الجواب الصح سرّي، وأول صح بس يفوز", async () => {
  const { code, key } = await newRoom();
  for (const [p, n] of [["a", "أ"], ["b", "ب"], ["c", "ج"]]) await join(code, p, n);
  await call("secret", { method: "PUT", room: code, key, body: { rid: "f1", i: 3 } });
  await put(code, key, { mode: "fast", fast: { q: { rid: "f1", end: Date.now() + 30e3, done: false } } });
  assert.equal(JSON.stringify((await call("state", { room: code })).data).includes('"i":3'), false, "الجواب ما يطلع للاعبين");
  const w = await call("fast", { method: "POST", room: code, body: { pid: "a", rid: "f1", i: 1 } });
  assert.deepEqual([w.data.correct, w.data.won], [false, false]);
  assert.equal((await call("fast", { method: "POST", room: code, body: { pid: "a", rid: "f1", i: 3 } })).status, 409, "ما يجاوب مرتين");
  const b = await call("fast", { method: "POST", room: code, body: { pid: "b", rid: "f1", i: 3 } });
  const c = await call("fast", { method: "POST", room: code, body: { pid: "c", rid: "f1", i: 3 } });
  assert.deepEqual([b.data.won, c.data.won], [true, false]);
  assert.equal((await call("state", { room: code })).data.winner.name, "ب");
});

test("أسرع إجابة: السؤال يبدأ للكل بعد العد التنازلي، وما أحد يجاوب قبله", async () => {
  const { code, key } = await newRoom();
  await join(code, "a", "أ");
  await call("secret", { method: "PUT", room: code, key, body: { rid: "f2", i: 0 } });
  await put(code, key, { mode: "fast", fast: { q: { rid: "f2", secs: 30, done: false } } });
  const q = (await call("state", { room: code })).data.game.fast.q;
  assert.ok(q.go > Date.now() + 1000, "وقت البداية بعد العد التنازلي");
  assert.equal(q.end, q.go + 30e3, "الوقت يبدأ من بعد العد");
  assert.equal((await call("fast", { method: "POST", room: code, body: { pid: "a", rid: "f2", i: 0 } })).status, 409, "ما يجاوب قبل البداية");
});

test("تخمين الكلمة: الكتابة تتوحد، ٣ محاولات، وأول صح يفوز", async () => {
  const { code, key } = await newRoom();
  for (const [p, n] of [["a", "أ"], ["b", "ب"]]) await join(code, p, n);
  await call("secret", { method: "PUT", room: code, key, body: { rid: "z1", a: "الطائف" } });
  await put(code, key, { mode: "word", puz: { kind: "word", q: { rid: "z1", end: Date.now() + 30e3, done: false } } });
  assert.equal(JSON.stringify((await call("state", { room: code })).data).includes("طائف"), false, "الكلمة ما تطلع للاعبين");
  const w1 = await call("puz", { method: "POST", room: code, body: { pid: "a", rid: "z1", a: "تبوك" } });
  assert.deepEqual([w1.data.correct, w1.data.left], [false, 2]);
  const ok = await call("puz", { method: "POST", room: code, body: { pid: "b", rid: "z1", a: "طايف" } });
  assert.deepEqual([ok.data.correct, ok.data.won], [true, true], "طايف = الطائف");
  assert.equal((await call("puz", { method: "POST", room: code, body: { pid: "a", rid: "z1", a: "الطائف" } })).status, 409, "بعد الفايز تنقفل");
  assert.equal((await call("state", { room: code })).data.winner.name, "ب");
});

test("رتّب البيت: محاولة وحدة، والصح كلهم بالترتيب", async () => {
  const { code, key } = await newRoom();
  for (const [p, n] of [["a", "أ"], ["b", "ب"], ["c", "ج"]]) await join(code, p, n);
  await call("secret", { method: "PUT", room: code, key, body: { rid: "z2", a: "قم للمعلم وفه التبجيلا" } });
  await put(code, key, { mode: "line", puz: { kind: "line", q: { rid: "z2", end: Date.now() + 30e3, done: false } } });
  assert.equal((await call("puz", { method: "POST", room: code, body: { pid: "a", rid: "z2", a: "قم للمعلم وفه التبجيلا" } })).data.won, true);
  assert.equal((await call("puz", { method: "POST", room: code, body: { pid: "b", rid: "z2", a: "للمعلم قم وفه التبجيلا" } })).data.correct, false);
  assert.equal((await call("puz", { method: "POST", room: code, body: { pid: "b", rid: "z2", a: "قم للمعلم وفه التبجيلا" } })).status, 409, "محاولة وحدة");
  assert.equal((await call("puz", { method: "POST", room: code, body: { pid: "c", rid: "z2", a: "قم للمعلم وفه التبجيلا" } })).data.won, false);
  const st = (await call("state", { room: code })).data;
  assert.deepEqual([st.right, st.tried.length], [["أ", "ج"], 3]);
});

test("المسابقة: تتقفل إذا جاوب الكل إلا واحد", async () => {
  const { code, key } = await newRoom();
  for (const [p, n] of [["a", "أ"], ["b", "ب"], ["c", "ج"]]) await join(code, p, n);
  await put(code, key, { mode: "quiz", devs: 3, quiz: { q: { qid: "c1", end: Date.now() + 30e3 } } });
  assert.equal((await call("answer", { method: "POST", room: code, body: { pid: "a", qid: "c1", i: 0 } })).data.ok, true);
  assert.equal((await call("answer", { method: "POST", room: code, body: { pid: "a", qid: "c1", i: 1 } })).data.ok, false, "ما يجاوب مرتين ولا ياخذ مكان");
  assert.equal((await call("answer", { method: "POST", room: code, body: { pid: "b", qid: "c1", i: 0 } })).data.ok, true);
  assert.equal((await call("answer", { method: "POST", room: code, body: { pid: "c", qid: "c1", i: 0 } })).status, 409, "المتأخر ينقفل عليه");
  await put(code, key, { mode: "poll", devs: 3, quiz: { q: { qid: "c2", end: Date.now() + 30e3, poll: true } } });
  for (const p of ["a", "b", "c"]) assert.equal((await call("answer", { method: "POST", room: code, body: { pid: p, qid: "c2", i: 0 } })).data.ok, true, "التصويت للكل");
});

test("التقييم: المتكلم بس يقول انتهيت، وما يقيّم نفسه", async () => {
  const { code, key } = await newRoom();
  await join(code, "a", "أحمد");
  await join(code, "b", "خالد");
  await put(code, key, { mode: "talk", talk: { tid: "t1", name: "أحمد", phase: "talk" } });
  assert.equal((await call("done", { method: "POST", room: code, body: { pid: "b", tid: "t1" } })).status, 409);
  assert.equal((await call("done", { method: "POST", room: code, body: { pid: "a", tid: "t1" } })).status, 200);
  assert.equal((await call("state", { room: code })).data.done, true);
  await put(code, key, { mode: "talk", talk: { tid: "t1", name: "أحمد", phase: "rate", rateEnd: Date.now() + 10e3 } });
  assert.equal((await call("rate", { method: "POST", room: code, body: { pid: "a", tid: "t1", v: 10 } })).status, 409);
  assert.equal((await call("rate", { method: "POST", room: code, body: { pid: "b", tid: "t1", v: 11 } })).status, 400);
  assert.equal((await call("rate", { method: "POST", room: code, body: { pid: "b", tid: "t1", v: 8 } })).status, 200);
  assert.deepEqual((await call("state", { room: code })).data.rated, ["b"]);
});

test("طرد لاعب ومسح الكل يفتح الأسماء من جديد", async () => {
  const { code, key } = await newRoom();
  await join(code, "a", "أحمد");
  await call("kick", { method: "POST", room: code, key, body: { pid: "a" } });
  assert.equal((await join(code, "b", "أحمد")).status, 200, "الاسم رجع متاح");
  await call("manual", { method: "POST", room: code, key, body: { name: "جدي" } });
  assert.equal((await call("state", { room: code })).data.seats, 2);
  await call("players", { method: "DELETE", room: code, key });
  assert.equal((await call("state", { room: code })).data.seats, 0);
});

test("الإحصائيات والمتصلين", async () => {
  await call("ping?pid=v1");
  await call("ping?pid=v1");
  await call("ping?pid=v2");
  const hb = await call("hb", { method: "POST", body: { pid: "v1" } });
  assert.ok(hb.data.online >= 1);
  const st = (await call("stats", { pin: "4321" })).data;
  assert.equal(st.days.length, 14);
  assert.equal(st.days[0].v, 2, "كل جهاز مرة وحدة في اليوم");
  assert.ok(st.days[0].r >= 1);
});

test("حفظ الحالة: النسخة القديمة تنرفض وترجع الحالة الحالية", async () => {
  const { code, key } = await newRoom();
  const a = await call("game", { method: "PUT", room: code, key, body: { game: { mode: "idle" }, base: 0 } });
  assert.equal(a.data.rev, 1);
  const b = await call("game", { method: "PUT", room: code, key, body: { game: { mode: "quiz" }, base: 1 } });
  assert.equal(b.data.rev, 2);
  const stale = await call("game", { method: "PUT", room: code, key, body: { game: { mode: "fast" }, base: 1 } });
  assert.equal(stale.status, 409, "تبويب ثاني بنسخة قديمة");
  assert.equal(stale.data.game.mode, "quiz");
  const results = await Promise.all([3, 4].map(() => call("game", { method: "PUT", room: code, key, body: { game: { mode: "talk" }, base: 2 } })));
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409], "طلبين بنفس اللحظة: واحد بس يمشي");
});

test("وقت النهاية يختمه السيرفر، وما ينمدّ بعدين", async () => {
  const { code, key } = await newRoom();
  const t0 = Date.now();
  const r = await call("game", { method: "PUT", room: code, key, body: { base: 0, game: { mode: "quiz", quiz: { q: { qid: "q1", secs: 20, end: t0 + 999e6 } } } } });
  const end = r.data.stamp.q.end;
  assert.ok(end >= t0 + 20e3 && end <= Date.now() + 20e3, "الساعة ساعة السيرفر، مو ساعة الجوال");
  const r2 = await call("game", { method: "PUT", room: code, key, body: { base: 1, game: { mode: "quiz", quiz: { q: { qid: "q1", secs: 300, rev: true } } } } });
  assert.equal(r2.data.stamp.q.end, end, "نفس السؤال يحتفظ بنهايته");
  const r3 = await call("game", { method: "PUT", room: code, key, body: { base: 2, game: { mode: "talk", talk: { tid: "t1", phase: "talk", dur: 60 } } } });
  assert.ok(r3.data.stamp.t.end >= Date.now() + 59e3);
});

test("نفس الجهاز يسجّل باسمين بنفس اللحظة: ياخذ مقعد واحد", async () => {
  const { code } = await newRoom();
  const [x, y] = await Promise.all([join(code, "same", "سعد"), join(code, "same", "فهد")]);
  assert.equal(x.data.name, y.data.name, "الاسم نفسه في الردين");
  assert.equal((await call("state", { room: code })).data.seats, 1);
  assert.equal((await join(code, "other", x.data.name === "سعد" ? "فهد" : "سعد")).status, 200, "الاسم الثاني رجع متاح");
});

test("التنظيف اليومي يحذف الألعاب القديمة بس", async () => {
  const old = await newRoom(), fresh = await newRoom();
  const meta = await store.get("r/" + old.code + "/meta", { type: "json" });
  await store.setJSON("r/" + old.code + "/meta", { ...meta, at: Date.now() - 40 * 864e5 });
  await join(old.code, "z", "قديم");
  const r = await cleanup(store);
  assert.ok(r.rooms >= 1);
  assert.equal((await call("state", { room: old.code })).status, 404);
  assert.equal((await call("state", { room: fresh.code })).status, 200);
});
