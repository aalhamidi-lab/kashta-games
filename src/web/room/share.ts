import { say } from "#web/ui/notices.ts";

const MAIN_SITE = "1.allamma.workers.dev";
const SHORT_NAME = "allamma.pages.dev";

export const siteName = () => (window.location.hostname === MAIN_SITE ? SHORT_NAME : window.location.host);

const address = (path: string) => `${window.location.protocol}//${siteName()}${path}`;

// what: a game that people can be sent to, with the number of its door if it has one.
interface Room {
  code: string;
  key: string | null;
}

const askFor = ({ code, key }: Room) => `?g=${code}${key === null ? "" : `&k=${key}`}`;

export const linkTo = (room: Room) => address(`/${askFor(room)}`);

type Shared = Record<"title" | "text" | "url", string>;

export const inviteTo = (room: Room, title: string): Shared => ({
  title,
  text: `تعال العب معنا في «${title}». رمز اللعبة: ${room.code}${room.key === null ? "" : `، والرقم السري: ${room.key}`}`,
  url: linkTo(room),
});

export const screenOf = (room: Room, title: string): Shared => ({
  title,
  text: `شاشة العرض للعبة «${title}»`,
  url: address(`/tv${askFor(room)}`),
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
