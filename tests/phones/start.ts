import { runSite } from "../run-site.ts";

const PORT = 9320;
export const ADDRESS = `http://127.0.0.1:${PORT}`;
export const OWNER_PIN = "phones-pin-5";

export default async function startSite() {
  const { stop } = await runSite(PORT, { ADMIN_PIN: OWNER_PIN, OLD_SITE: "" });
  return stop;
}
