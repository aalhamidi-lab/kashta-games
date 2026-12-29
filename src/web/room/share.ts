import { say } from "#web/ui/notices.ts";

const MAIN_SITE = "1.allamma.workers.dev";
const SHORT_NAME = "allamma.pages.dev";

export const siteName = () => (window.location.hostname === MAIN_SITE ? SHORT_NAME : window.location.host);

const address = (path: string) => `${window.location.protocol}//${siteName()}${path}`;

export const linkTo = (code: string) => address(`/?g=${code}`);

type Shared = Record<"title" | "text" | "url", string>;

export const inviteTo = (code: string, title: string): Shared => ({
  title,
  text: `تعال العب معنا في «${title}». رمز اللعبة: ${code}`,
  url: linkTo(code),
});

export const screenOf = (code: string, title: string): Shared => ({
  title,
  text: `شاشة العرض للعبة «${title}»`,
  url: address(`/tv?g=${code}`),
});

export const copyLink = async ({ url }: Shared) => {
  try {
    await navigator.clipboard.writeText(url);
    say("انتسخ الرابط", "done");
  } catch {
    say(url);
  }
};

// why: closing the share menu is reported as an error, and nothing went wrong.
export const wasCancelled = (error: unknown) => error instanceof DOMException && error.name === "AbortError";

export const shareLink = async (shared: Shared) => {
  if (typeof navigator.share !== "function") {
    await copyLink(shared);
    return;
  }
  try {
    await navigator.share(shared);
  } catch (error) {
    if (!wasCancelled(error)) await copyLink(shared);
  }
};
