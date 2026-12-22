// غلاف Cloudflare Pages: كل طلبات /api/* تمر من هنا إلى server/api.mjs.
// القاعدة D1 مربوطة باسم DB، والرمز السري في متغير ADMIN_PIN (Secret في إعدادات المشروع).
import handler from "../../server/api.mjs";
import { cleanup } from "../../server/cleanup.mjs";
import { d1Store, SCHEMA } from "../../server/d1store.mjs";

let ready = null;
export async function onRequest({ request, env, waitUntil }) {
  if (!env.DB) return new Response(JSON.stringify({ error: "القاعدة مو مربوطة" }), { status: 500, headers: { "content-type": "application/json; charset=utf-8" } });
  ready ||= env.DB.exec(SCHEMA).catch((e) => { ready = null; throw e; });
  await ready;
  const s = d1Store(env.DB);
  globalThis.__kashtaStore = s;
  globalThis.__kashtaPin = env.ADMIN_PIN || "";
  globalThis.__kashtaAssets = env.ASSETS;
  // تنظيف خفيف بالصدفة بدل الجدولة: تقريبًا مرة كل ألفين طلب
  if (Math.random() < 0.0005) waitUntil(cleanup(s).catch(() => {}));
  return handler(request, { ip: request.headers.get("cf-connecting-ip") || "" }, s);
}
