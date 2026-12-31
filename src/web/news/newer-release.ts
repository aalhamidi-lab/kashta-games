import * as v from "valibot";

import { RELEASES } from "#web/copy/releases.ts";
import { save } from "#web/saved.ts";
import { Store } from "#web/table/store.ts";

const LOOK_EVERY_MS = 600_000;

const NewerSchema = v.object({
  no: v.string(),
  news: v.array(v.object({ title: v.string(), text: v.string(), segment: v.optional(v.string()) })),
});

export type NewerRelease = v.InferOutput<typeof NewerSchema>;

// what: the release that the site has now, once it is one that this open page has never heard of.
export const newerRelease = new Store<NewerRelease | null>(null);

const putOff = new Set<string>();

// why: a sheet that opens by itself must not cover what somebody is reading, or come between them and what they write.
const isBusy = () =>
  document.querySelector("dialog[open]") !== null ||
  // why: Safari takes `:focus` away from a page that is not in front yet, and that is when this one looks.
  document.activeElement?.matches("input, textarea") === true;

const look = async () => {
  if (document.visibilityState === "hidden" || !navigator.onLine) return;
  const response = await fetch("/version.json", { cache: "no-store" }).catch(() => null);
  const answer: unknown = await response?.json().catch(() => null);
  const { success, output } = v.safeParse(NewerSchema, answer);
  if (!success || putOff.has(output.no) || RELEASES.some(({ no }) => no === output.no)) return;
  if (!isBusy()) newerRelease.set(output);
};

export const watchForRelease = () => {
  const lookAgain = () => void look();
  lookAgain();
  const timer = window.setInterval(lookAgain, LOOK_EVERY_MS);
  document.addEventListener("visibilitychange", lookAgain);
  return () => {
    window.clearInterval(timer);
    document.removeEventListener("visibilitychange", lookAgain);
  };
};

export const putOffRelease = ({ no }: NewerRelease) => {
  putOff.add(no);
  newerRelease.set(null);
};

export const takeRelease = ({ no }: NewerRelease) => {
  // why: whoever has read what is new here does not need the same list again after the page comes back.
  save("seen-news", no);
  window.location.reload();
};
