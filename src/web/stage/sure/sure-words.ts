import type { PersonView, SureView } from "#game/index.ts";
import { counted, POINTS } from "#web/copy/arabic.ts";
import { inWords, namesOf, nobodyText, pointsOf } from "#web/stage/awards.ts";
import { afterTurn } from "#web/stage/turn/turn-call.ts";
import { winnersText, type VerdictWords } from "#web/stage/verdict-words.ts";

type Outcome = "won" | "wrong" | "missed" | "watched";

interface Around {
  people: PersonView[];
  me: string | null;
  // what: whoever plays after this one, when one phone goes around.
  next: string | undefined;
  // why: when everyone's result comes out one by one beside these words, they must not tell it first.
  isReckoned?: boolean;
}

const MOOD = { won: "cheer", wrong: "oops", missed: "oops", watched: "hello" } as const;

const TITLE: Record<Outcome, string> = {
  won: "كفو عليك!",
  wrong: "ما صابت",
  missed: "فاتك السؤال",
  watched: "انكشف الجواب",
};

const TURN_TITLE: Record<Outcome, string> = {
  won: "صح عليك!",
  wrong: "ما صابت",
  missed: "بدون جواب",
  watched: "بدون جواب",
};

export const purseText = (purse: number) =>
  purse === 0 ? "خلصت نقاطك في الجولة، وتقدر تلعب بخمس من عندنا" : `معك ${counted(purse, POINTS)}`;

const outcomeFor = (ask: SureView, person: string | null): Outcome => {
  if (person === null) return "watched";
  if (pointsOf(ask, person) > 0) return "won";
  // why: a host sees the turn of somebody on another phone, whose answer is not theirs.
  return ask.done.includes(person) ? "wrong" : "missed";
};

const whoWon = ({ awards }: SureView, people: PersonView[]) => {
  const winners = awards.filter(({ points }) => points > 0).map(({ person }) => person);
  return winners.length === 0 ? nobodyText(people) : winnersText(namesOf(people, winners));
};

// what: the line that ends such a question: what it did to my points, and who was right or plays next.
export const sureWords = (ask: SureView, { people, me, next, isReckoned = false }: Around): VerdictWords => {
  const person = ask.player ?? me;
  const outcome = outcomeFor(ask, person);
  const mood = MOOD[outcome];
  const purse = person === null ? undefined : ask.purses[person];
  const left = purse === undefined ? "" : `${purseText(purse)}. `;
  if (ask.player === null)
    return { mood, title: TITLE[outcome], detail: isReckoned ? left.trim() : `${left}${whoWon(ask, people)}` };

  const detail = afterTurn(people, next);
  if (ask.player === me) return { mood, title: TITLE[outcome], detail: `${left}${detail}` };
  return { mood, title: `${inWords(namesOf(people, [ask.player]))}: ${TURN_TITLE[outcome]}`, detail };
};
