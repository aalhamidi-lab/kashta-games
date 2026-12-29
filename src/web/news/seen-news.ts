import * as v from "valibot";

import type { Segment } from "#game/index.ts";
import { RELEASES, releasesWithout, titleOf } from "#web/copy/releases.ts";
import { readSaved, save } from "#web/saved.ts";
import { Store } from "#web/table/store.ts";

const SAVED_AS = "seen-news";
// what: what a phone keeps once somebody has played on it or opened a game with it.
const SIGNS_OF_PLAY = ["my-name", "recent-games", "solo-game"];
const NAMED = 2;

const newestNo = () => RELEASES[0]?.no ?? "";

export const seenNews = new Store<string | null>(readSaved(SAVED_AS, v.string()));

export const markNewsSeen = () => {
  save(SAVED_AS, newestNo());
  seenNews.set(newestNo());
};

// why: to somebody who comes for the first time everything is new, and a list of changes would only confuse them.
export const welcomeNewcomer = () => {
  const hasPlayed = SIGNS_OF_PLAY.some(name => readSaved(name, v.unknown()) !== null);
  if (seenNews.get() === null && !hasPlayed) markNewsSeen();
};

export const isFresh = (seen: string | null) => seen !== newestNo();

// what: the names of what is new since the last visit, the segments first.
export const headline = (seen: string | null, removed: readonly Segment[]) => {
  const last = RELEASES.findIndex(({ no }) => no === seen);
  const missed = new Set(RELEASES.slice(0, last === -1 ? RELEASES.length : last).map(({ no }) => no));
  const news = releasesWithout(removed)
    .filter(({ no }) => missed.has(no))
    .flatMap(release => release.news);
  const segments = news.filter(item => "segment" in item);
  const others = news.filter(item => !("segment" in item));
  const names = [...segments.map(item => `«${titleOf(item)}»`), ...others.map(titleOf)];
  const more = names.length > NAMED ? "، وغيرها" : "";
  return names.slice(0, NAMED).join("، و") + more;
};
