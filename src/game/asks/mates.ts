import { UNTIMED, type NewAsk } from "#game/asks/new-ask.ts";
import { drawFresh, shuffle } from "#game/chance.ts";
import { atTable, phonesHere, withoutPhone } from "#game/people.ts";
import { FULL_POINTS, takesTurns } from "#game/rules.ts";
import type { Ask, Award, Context, Game, MatesAsk } from "#game/types.ts";

const HOUR = 3600;

// what: everyone at the table in an order of its own, so that each of them is guessed about once in a round.
export const turnsToBeGuessed = (game: Game, { random }: Context) =>
  shuffle(
    atTable(game).map(({ id }) => id),
    random
  );

const earlierIn = ({ stage }: Game, no: number) =>
  no > 0 && stage?.kind === "round" && stage.ask.kind === "mates" ? [...stage.ask.before, stage.ask.about] : [];

export const newMates = (
  game: Game,
  { no, queue }: { no: number; queue: string[] },
  context: Context
): NewAsk | null => {
  const { bank, random, newId } = context;
  const [about] = queue;
  const drawn = drawFresh({ items: bank.tastes, used: game.used.tastes, level: game.settings.level, random });
  if (drawn === null || about === undefined) return null;

  const { text, options } = drawn.item;
  const isAloud = takesTurns(withoutPhone(game).length, phonesHere(game, context).length);
  return {
    used: { ...game.used, tastes: drawn.used },
    ask: {
      ...UNTIMED,
      kind: "mates",
      id: newId(),
      category: "",
      text,
      options,
      origins: [],
      right: null,
      reference: "",
      picks: {},
      about,
      isAloud,
      before: earlierIn(game, no),
    },
    seconds: isAloud ? HOUR : game.settings.answerSeconds,
  };
};

// what: the guesses are in, and the one they are about still has to say it, on their phone or out loud.
export const isUntold = (ask: Ask): ask is MatesAsk =>
  ask.kind === "mates" && !ask.isRevealed && !(ask.about in ask.picks) && (ask.isAloud || ask.closedAt !== null);

// why: nobody knows the right answer before it is out, not even this record, so it is set at that moment.
export const withTruth = (ask: Ask): Ask =>
  ask.kind === "mates" ? { ...ask, right: ask.picks[ask.about]?.option ?? null } : ask;

export const matesAwards = ({ picks, about, right }: MatesAsk): Award[] =>
  Object.entries(picks)
    .filter(([person, { option }]) => person !== about && option === right)
    .sort(([, a], [, b]) => a.at - b.at)
    .map(([person]) => ({ person, points: FULL_POINTS }));
