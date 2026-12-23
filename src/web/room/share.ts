import { say } from "#web/ui/notices.ts";

const MAIN_SITE = "1.allamma.workers.dev";
const SHORT_ADDRESS = "https://allamma.pages.dev/";

export const linkTo = (code: string) => {
  const { hostname, origin } = window.location;
  return `${hostname === MAIN_SITE ? SHORT_ADDRESS : `${origin}/`}?g=${code}`;
};

export const copyLink = async (code: string) => {
  try {
    await navigator.clipboard.writeText(linkTo(code));
    say("انتسخ الرابط، أرسله للربع");
  } catch {
    say(`الرمز: ${code}`);
  }
};

const wasCancelled = (error: unknown) => error instanceof DOMException && error.name === "AbortError";

export const shareLink = async (code: string, title: string) => {
  if (typeof navigator.share !== "function") {
    await copyLink(code);
    return;
  }
  try {
    await navigator.share({ title, text: `تعال العب معنا في «${title}». رمز اللعبة: ${code}`, url: linkTo(code) });
  } catch (error) {
    if (!wasCancelled(error)) await copyLink(code);
  }
};
