import { FULL_POINTS, type GlobeView, type PersonView } from "#game/index.ts";
import { inWords, namesOf, nobodyText, pointsOf } from "#web/stage/awards.ts";
import { winnersText, type VerdictWords } from "#web/stage/verdict-words.ts";

type Outcome = "right" | "near" | "wrong" | "missed" | "watched";

interface Around {
  people: PersonView[];
  me: string | null;
  // what: whoever plays after this one, when one phone goes around.
  next: string | undefined;
}

const MOOD = { right: "cheer", near: "hello", wrong: "oops", missed: "oops", watched: "hello" } as const;

const TITLE: Record<Outcome, string> = {
  right: "كفو عليك!",
  near: "قريب! هذي جارتها",
  wrong: "ما صابت",
  missed: "فاتك السؤال",
  watched: "انكشف الجواب",
};

const TURN_TITLE: Record<Outcome, string> = {
  right: "جابها صح!",
  near: "قريب!",
  wrong: "ما صابت",
  missed: "بدون جواب",
  watched: "بدون جواب",
};

const outcomeFor = (ask: GlobeView, person: string | null): Outcome => {
  if (person === null) return "watched";
  const points = pointsOf(ask, person);
  if (points > 0) return points < FULL_POINTS ? "near" : "right";
  return ask.picks.some(pick => pick.person === person) ? "wrong" : "missed";
};

const whoWon = (ask: GlobeView, people: PersonView[]) => {
  const winners = ask.awards.filter(({ points }) => points >= FULL_POINTS).map(({ person }) => person);
  return winners.length === 0 ? nobodyText(people) : winnersText(namesOf(people, winners));
};

// what: the line that ends a question on the globe: how close I came, and who found it or who is next.
export const globeWords = (ask: GlobeView, { people, me, next }: Around): VerdictWords => {
  const outcome = outcomeFor(ask, ask.player ?? me);
  const mood = MOOD[outcome];
  if (ask.player === null) return { mood, title: TITLE[outcome], detail: whoWon(ask, people) };

  const [nextName] = namesOf(people, [next ?? ""]);
  const detail = nextName === undefined ? "خلصت الأدوار، باقي النتائج" : `الدور الجاي: ${nextName}`;
  if (ask.player === me) return { mood, title: TITLE[outcome], detail };
  return { mood, title: `${inWords(namesOf(people, [ask.player]))}: ${TURN_TITLE[outcome]}`, detail };
};
