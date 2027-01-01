import * as v from "valibot";

import { fetchBank, PlayableSchema } from "#web/api.ts";

const QUESTIONS = "/kept/questions";
const DAY_MS = 86_400_000;

const KeptSchema = v.object({ at: v.number(), playable: PlayableSchema });

// why: the name and this address are also those of the worker, which clears away whatever it does not know.
export const openShelf = async () => caches.open("milh");

const readKept = async () => {
  const kept = await (await openShelf()).match(QUESTIONS);
  return v.parse(KeptSchema, await kept?.json());
};

// what: the questions as the owner has them now, which are also kept for when there is no network.
export const freshQuestions = async () => {
  const playable = await fetchBank();
  const kept = new Response(JSON.stringify({ at: Date.now(), playable }));
  // why: a private window keeps nothing, and the game goes on with what has just come.
  await openShelf()
    .then(async shelf => shelf.put(QUESTIONS, kept))
    .catch(() => null);
  return playable;
};

export const keptQuestions = async () => (await readKept()).playable;

export const hasQuestions = async () =>
  readKept().then(
    () => true,
    () => false
  );

export const renewQuestions = async () => {
  const at = await readKept().then(
    kept => kept.at,
    () => 0
  );
  if (Math.abs(Date.now() - at) > DAY_MS) await freshQuestions().catch(() => null);
};
