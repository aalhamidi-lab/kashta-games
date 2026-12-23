// اختبار شامل بالمتصفح: npm run test:e2e (يحتاج Playwright مثبّت)
// يشغّل السيرفر المحلي، ويلعب بجوال مدير وجوالين لاعبين.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import assert from "node:assert/strict";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
// E2E_URL: يختبر سيرفر شغال (مثلاً wrangler pages dev) بدل السيرفر المحلي
const PORT = 8799, URL0 = process.env.E2E_URL || "http://localhost:" + PORT;
const srv = process.env.E2E_URL ? { kill() {} } : spawn(process.execPath, [new URL("../dev/server.mjs", import.meta.url).pathname], { env: { ...process.env, PORT: String(PORT), ADMIN_PIN: "1234" }, stdio: "pipe" });
if (!process.env.E2E_URL) await new Promise((r) => srv.stdout.once("data", r));
const step = (m) => console.log("✓", m);
const errors = [];
const b = await chromium.launch();
const phone = async () => { const c = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await c.newPage(); p.on("pageerror", (e) => errors.push(e.message)); return p; };
const content = await (await fetch(URL0 + "/content.json")).json();
const answerOf = (q) => content.questions.find((x) => x[1] === q)?.[2];
try {
  // مدير اللعبة يسوي لعبة
  const H = await phone();
  await H.goto(URL0);
  await H.click("#newRoom");
  await H.waitForURL(/\?g=/);
  const code = new URL(H.url()).searchParams.get("g");
  await H.waitForSelector("#hostCtrl:not([hidden])");
  // على الموقع الحقيقي عدد اللاعبين الافتراضي ممكن يكون قليل، فالمدير يرفعه لـ٨
  if (process.env.E2E_URL) { await H.click("#tab-admin"); await H.selectOption("#slots", "8"); await H.waitForTimeout(1500); await H.click("#tab-play"); }
  step("المدير سوّى لعبة " + code);

  // نفس المدير يفتح اللعبة في تبويب ثاني: التبويب الثاني ما يصير مدير
  const H2 = await H.context().newPage();
  H2.on("pageerror", (e) => errors.push(e.message));
  await H2.goto(H.url());
  await H2.waitForTimeout(2000);
  assert.equal(await H2.isHidden("#hostCtrl"), true, "التبويب الثاني ما يتحكم");
  await H2.close();
  step("تبويب ثاني لنفس المدير صار مشاهد بس");

  // لاعبين يسجّلون، والاسم المكرر ينرفض
  const A = await phone(), B = await phone();
  for (const [p, n] of [[A, "أحمد"], [B, "خالد"]]) {
    await p.goto(URL0 + "/?g=" + code);
    await p.fill("#jName", n);
    await p.click("#jForm button");
    await p.waitForFunction((n) => document.querySelector("#joinMsg").textContent.includes(n), n);
  }
  const D = await phone();
  await D.goto(URL0 + "/?g=" + code);
  await D.fill("#jName", "أحمد");
  await D.click("#jForm button");
  await D.waitForFunction(() => document.querySelector("#joinMsg").textContent.includes("مأخوذ"));
  step("لاعبين سجّلوا، والاسم المكرر انرفض");
  await H.waitForFunction(() => document.querySelector("#watchers").textContent.includes("٢"), null, { timeout: 8000 });

  // المسابقة: أحمد يجاوب صح وخالد غلط
  await H.click('#modeBtns [data-m="quiz"]');
  await H.click("#qGo");
  await A.waitForSelector("#qOpts button:not([disabled])");
  const q = await A.textContent("#qText"), right = answerOf(q);
  assert.ok(right, "لقينا جواب السؤال");
  await A.locator("#qOpts button", { hasText: right }).first().click();
  // لاعبين اثنين: السؤال يتقفل بعد أول جواب (الكل إلا واحد)، فخالد ما يلحق
  await A.waitForFunction(() => document.querySelector("#qWin").textContent.includes("أحمد"), null, { timeout: 8000 });
  await B.waitForFunction(() => document.querySelector("#qOpts button") && !document.querySelector("#qOpts button:not([disabled])"), null, { timeout: 8000 });
  await B.waitForFunction(() => /أحمد[\s\S]*١٠/.test(document.querySelector("#score").textContent), null, { timeout: 8000 });
  step("المسابقة: تقفلت بعد ما جاوب الكل إلا واحد، وأحمد أخذ ١٠");
  await H.click("#qEnd");

  // أسرع إجابة: خالد يجاوب صح أول
  await H.click('#modeBtns [data-m="fast"]');
  await H.click("#fGo");
  await H.waitForFunction(() => document.querySelector("#fText").textContent.includes("استعدوا"), null, { timeout: 5000 });
  assert.equal(await H.locator("#fOpts button").count(), 0, "المدير ما يشوف الخيارات قبل الكل");
  await B.waitForSelector("#fOpts button:not([disabled])");
  const fq = await B.textContent("#fText");
  await B.locator("#fOpts button", { hasText: answerOf(fq) }).first().click();
  await A.waitForFunction(() => document.querySelector("#fMsg").textContent.includes("خالد"), null, { timeout: 8000 });
  step("أسرع إجابة: عد تنازلي للكل، وخالد الأسرع وطلع اسمه عند الكل");
  await H.click("#fEnd");

  // اسحب وسولف: المتكلم يضغط انتهيت، والثاني يقيّم
  await H.click('#modeBtns [data-m="talk"]');
  await H.click("#tNext");
  await H.waitForSelector("#tStart:not([disabled])");
  const who = (await H.textContent("#tWho")).replace("دور ", "").trim();
  await H.click("#tStart");
  const [S1, S2] = who === "أحمد" ? [A, B] : [B, A];
  await S1.waitForSelector("#tDone:not([hidden])");
  await S1.click("#tDone");
  await S2.waitForSelector("#tRate:not([hidden]) button");
  await S2.click('#tRate button[data-v="8"]');
  await H.waitForFunction(() => document.querySelector("#tRes").textContent.includes("٨"), null, { timeout: 8000 });
  step("اسحب وسولف: " + who + " تكلم وأخذ تقييم ٨");

  // رتّب البيت: خالد يرتبه صح أول، وأحمد بعده
  await H.click('#modeBtns [data-m="line"]');
  await H.click("#zGo");
  await A.waitForSelector("#zPool", { timeout: 9000 });
  const toks = await A.$$eval("#zPool button", (bs) => bs.map((b) => b.textContent));
  const split = (l) => l.replace("|", " ").split(/\s+/).filter(Boolean);
  const order = split(content.lines.find((l) => split(l[0]).length === toks.length && [...split(l[0])].sort().join() === [...toks].sort().join())[0]);
  for (const p of [B, A]) {
    const used = new Set();
    for (const w of order) { const i = toks.findIndex((t, j) => t === w && !used.has(j)); used.add(i); await p.click('#zPool button[data-i="' + i + '"]'); }
    await p.click("#zSend");
    await p.waitForTimeout(700);
  }
  await H.waitForFunction(() => document.querySelector("#zMsg").textContent.includes("الأول"), null, { timeout: 12000 });
  assert.ok((await H.textContent("#zMsg")).includes("خالد"), "خالد الأول");
  step("رتّب البيت: خالد رتّبه أول، وأحمد صح بعده");
  await H.click("#zEnd");

  // مدير التطبيق: يغيّر العنوان من الصفحة الرئيسية بدون خطأ، وما يصير مدير لعبة غيره
  // على الموقع الحقيقي الرمز سري، فهالخطوة تنتخطى إذا E2E_SKIP_ADMIN=1
  if (!process.env.E2E_SKIP_ADMIN) {
  const ADM = await phone();
  await ADM.goto(URL0 + "/#admin");
  await ADM.fill("#pin", "1234");
  await ADM.click("#pinForm button");
  await ADM.waitForSelector("#adminBody:not([hidden])");
  await ADM.fill("#aTitle", "جمعة الاختبار");
  await ADM.click("#ttlForm button");
  await ADM.waitForTimeout(800);
  assert.ok(!(await ADM.textContent("#net")).includes("ما انحفظ"), "حفظ العنوان من الرئيسية بدون خطأ");
  await ADM.goto(URL0 + "/?g=" + code);
  await ADM.waitForTimeout(2000);
  assert.equal(await ADM.isHidden("#hostCtrl"), true, "مدير التطبيق ما يتحكم بلعبة غيره");
  assert.equal(await ADM.isHidden("#tab-admin"), true);
  step("مدير التطبيق: حفظ العنوان شغال، وما يصير مدير ثاني للعبة");
  }

  // صورة النتائج ولعبة جديدة
  await H.click("#tab-admin");
  const dl = H.waitForEvent("download", { timeout: 8000 }).catch(() => null);
  await H.click("#shotBtn");
  assert.ok(await dl, "نزلت صورة النتائج");
  await H.click("#newGame");
  await H.click("#newGame");
  await A.waitForSelector("#jForm:not([hidden])", { state: "attached", timeout: 8000 });
  await A.waitForFunction(() => document.querySelector("#score").textContent.includes("ما سجّل"), null, { timeout: 8000 });
  step("صورة النتائج نزلت، ولعبة جديدة مسحت اللاعبين والنقاط");

  assert.deepEqual(errors, [], "ما فيه أخطاء جافاسكربت");
  console.log("\nكل الاختبارات نجحت");
} finally {
  await b.close();
  srv.kill();
}
