// غلاف Cloudflare Workers: طلبات /api/* تروح لـserver/api.mjs، وباقي الملفات من public.
// القاعدة D1 مربوطة باسم DB، والرمز السري في متغير ADMIN_PIN (Secret في إعدادات الـWorker).
import handler from "../server/api.mjs";
import { cleanup } from "../server/cleanup.mjs";
import { d1Store, SCHEMA } from "../server/d1store.mjs";

let ready = null;
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
    if (!env.DB) return new Response(JSON.stringify({ error: "القاعدة مو مربوطة" }), { status: 500, headers: { "content-type": "application/json; charset=utf-8" } });
    ready ||= env.DB.exec(SCHEMA).catch((e) => { ready = null; throw e; });
    await ready;
    const s = d1Store(env.DB);
    globalThis.__kashtaStore = s;
    globalThis.__kashtaPin = env.ADMIN_PIN || "";
    globalThis.__kashtaAssets = env.ASSETS;
    return handler(request, { ip: request.headers.get("cf-connecting-ip") || "" }, s);
  },
  // تنظيف يومي مجدول (triggers.crons في wrangler.toml)
  async scheduled(event, env, ctx) {
    await env.DB.exec(SCHEMA);
    ctx.waitUntil(cleanup(d1Store(env.DB)).then((r) => console.log("cleanup", JSON.stringify(r))));
  },
};
