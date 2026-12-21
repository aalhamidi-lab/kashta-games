// تنظيف يومي (Netlify Scheduled Function): يحذف الألعاب اللي ما انلعبت من ٣٠ يوم،
// ونبضات «المتصلين» وعدّادات المحاولات القديمة. الإحصائيات والمحتوى والصور ما تنلمس.
import { getStore } from "@netlify/blobs";

const DAY = 864e5, ROOM_DAYS = 30;
const store = () => globalThis.__kashtaStore || getStore({ name: "kashta", consistency: "strong" });

export async function cleanup(s, now = Date.now()) {
  let rooms = 0, keys = 0;
  const del = async (list) => { await Promise.all(list.map((b) => s.delete(b.key))); keys += list.length; };
  const { directories = [] } = await s.list({ prefix: "r/", directories: true });
  for (const d of directories) {
    const code = d.replace(/^r\//, "").replace(/\/$/, "");
    if (!code) continue;
    const meta = await s.get("r/" + code + "/meta", { type: "json" });
    const game = await s.get("r/" + code + "/game", { type: "json" });
    const last = Math.max(meta?.at || 0, game?.ts || 0);
    if (now - last < ROOM_DAYS * DAY) continue;
    await del((await s.list({ prefix: "r/" + code + "/" })).blobs);
    rooms++;
  }
  const minute = Math.floor(now / 60e3), win = Math.floor(now / (15 * 60e3));
  await del((await s.list({ prefix: "on/" })).blobs.filter((b) => +b.key.split("/")[1] < minute - 2));
  await del((await s.list({ prefix: "rl/" })).blobs.filter((b) => +b.key.split("/")[2] < win - 1));
  return { rooms, keys };
}

export default async () => {
  const r = await cleanup(store());
  console.log("cleanup", r);
};

export const config = { schedule: "@daily" };
