import { dealQuestion } from "#game/asks/choice.ts";
import { isHandedAround, type Slot } from "#game/asks/in-turn.ts";
import { UNTIMED, type NewAsk } from "#game/asks/new-ask.ts";
import type { Swing } from "#game/round-types.ts";
import { CHOSEN_ALONE_MS, CHOSEN_MS, LEAST_SURE, START_PURSE, SURE_MS } from "#game/rules.ts";
import type { Award, Context, Game, Person, Round, SureAsk } from "#game/types.ts";

export const newSure = (game: Game, { player, grade }: Slot, context: Context): NewAsk | null => {
  const dealt = dealQuestion(game, "sure", context, grade);
  return (
    dealt && {
      used: dealt.used,
      ask: {
        ...UNTIMED,
        ...dealt.question,
        kind: "sure",
        id: context.newId(),
        player,
        step: "choosing",
        sure: {},
        picks: {},
      },
      seconds: game.settings.answerSeconds,
    }
  );
};

// what: what somebody has in hand in this round. Everyone starts with the same, and it never goes below nothing.
export const purseOf = ({ gains }: Pick<Round, "gains">, person: string) => gains[person] ?? START_PURSE;

const openingAt = (ask: SureAsk, opensAt: number): SureAsk => ({
  ...ask,
  opensAt,
  endsAt: opensAt + ask.endsAt - ask.opensAt,
});

export const choosesAt = ({ step, opensAt }: SureAsk) => (step === "choosing" ? opensAt - SURE_MS : 0);

const chosenMs = (ask: SureAsk) => (isHandedAround(ask) ? CHOSEN_ALONE_MS : CHOSEN_MS);

// what: the moment after which nobody can say any more how sure they are.
export const chosenAt = (ask: SureAsk) => ask.opensAt - chosenMs(ask);

// why: how sure the others are is half of the fun, so it stays on every screen for a moment before the question.
export const withChosen = (ask: SureAsk, now: number): SureAsk => ({
  ...openingAt(ask, now + chosenMs(ask)),
  step: "chosen",
});

export const sureOf = ({ sure }: SureAsk, person: string) => sure[person] ?? LEAST_SURE;

// why: whoever is here and said nothing plays for the least, or saying nothing would be the way to lose nothing.
export const withQuestionOut = (ask: SureAsk, players: Person[], now: number): SureAsk => ({
  ...openingAt(ask, now),
  step: "out",
  sure: { ...Object.fromEntries(players.map(({ id }) => [id, LEAST_SURE])), ...ask.sure },
});

// why: the first result brings what everyone started with, so a round that stops before it leaves nobody with a gift.
export const startPurses = ({ gains }: Round, ask: SureAsk): Award[] =>
  Object.keys(ask.sure)
    .filter(person => !(person in gains))
    .map(person => ({ person, points: START_PURSE }));

// why: a round may end with less than one of its questions gave, so it remembers what came in and what went out.
export const withSwings = (round: Round, awards: Award[]): Round => {
  const { swings = {} } = round;
  const changed = awards.map(({ person, points }): [string, Swing] => {
    const { won, lost } = swings[person] ?? { won: 0, lost: 0 };
    return [person, { won: won + Math.max(0, points), lost: lost - Math.min(0, points) }];
  });
  return { ...round, swings: { ...swings, ...Object.fromEntries(changed) } };
};

// why: nobody loses more than they have, and whoever won most stands first.
export const sureAwards = (round: Round, ask: SureAsk, people: Person[]): Award[] => {
  const inHand = (person: string) => {
    const points = people.find(({ id }) => id === person)?.points ?? 0;
    // why: the host may have cleared the points in the middle of the round.
    return Math.min(purseOf(round, person), person in round.gains ? points : points + START_PURSE);
  };
  return Object.entries(ask.sure)
    .map(([person, points]) => {
      const isRight = ask.picks[person]?.option === ask.right;
      return { person, points: isRight ? points : -Math.min(points, inHand(person)) };
    })
    .filter(({ points }) => points !== 0)
    .sort((a, b) => b.points - a.points);
};
