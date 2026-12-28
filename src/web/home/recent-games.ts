import * as v from "valibot";

import { readSaved, save } from "#web/saved.ts";

const SAVED_AS = "recent-games";
const KEPT = 4;
const DAY_MS = 86_400_000;
const LASTS_DAYS = 30;

const RecentGamesSchema = v.array(v.object({ code: v.string(), title: v.string(), at: v.number() }));

export const recentGames = () =>
  (readSaved(SAVED_AS, RecentGamesSchema) ?? []).filter(({ at }) => Date.now() - at < LASTS_DAYS * DAY_MS);

// why: a game that got another code is still one game in the list.
export const remember = (code: string, firstCode: string, title: string) => {
  const others = recentGames().filter(game => game.code !== code && game.code !== firstCode);
  save(SAVED_AS, [{ code, title, at: Date.now() }, ...others].slice(0, KEPT));
};

export const forget = (code: string) => {
  save(
    SAVED_AS,
    recentGames().filter(game => game.code !== code)
  );
};
