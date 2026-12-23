import { runSite } from "../run-site.ts";
import { TWIN_WORDS } from "./game.ts";

const PORT = 9320;
export const ADDRESS = `http://127.0.0.1:${PORT}`;
export const OWNER_PIN = "phones-pin-5";

const askOwner = async (method: string, path: string, body: object, cookie = "") => {
  const answer = await fetch(`${ADDRESS}/api/owner/${path}`, {
    method,
    headers: { cookie },
    body: JSON.stringify(body),
  });
  if (!answer.ok) throw new Error(`${method} ${path} answered ${answer.status}`);
  return answer;
};

const removeTwinWords = async () => {
  const signedIn = await askOwner("POST", "session", { pin: OWNER_PIN });
  await askOwner("DELETE", "items", { deck: "words", ids: TWIN_WORDS }, signedIn.headers.getSetCookie().join("; "));
};

export default async function startSite() {
  const { stop } = await runSite(PORT, OWNER_PIN);
  try {
    await removeTwinWords();
  } catch (error) {
    await stop();
    throw error;
  }
  return stop;
}
