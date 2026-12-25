import type { MatesView, PersonView } from "#game/index.ts";
import { inWords, namesOf, pointsOf } from "#web/stage/awards.ts";
import { isByHand } from "#web/stage/same/by-hand.ts";
import { winnersText, type VerdictWords } from "#web/stage/verdict-words.ts";

export const nameOf = (people: PersonView[], id: string) => namesOf(people, [id])[0] ?? "";

export const matesTitle = ({ about }: MatesView, people: PersonView[], me: string | null) =>
  about === me ? "وش اختيارك؟" : `وش اختيار ${nameOf(people, about)}؟`;

interface Mine {
  picked: number | null;
  me: string | null;
}

const tellStatus = ({ about, isAloud, canTell }: MatesView, people: PersonView[], me: string | null) => {
  const name = nameOf(people, about);
  if (about === me && !isAloud) return "التوقعات وصلت، اضغط جوابك";
  if (!canTell) return `الجواب عند ${name}، اسمعوه`;
  return isAloud ? `كل واحد يقول توقعه، وبعدها اضغط جواب ${name}` : `اسألوا ${name}، واضغط الجواب`;
};

// what: what this phone has to do now, or whom everyone waits for.
export const matesStatus = (ask: MatesView, people: PersonView[], { picked, me }: Mine) => {
  if (ask.isUntold) return tellStatus(ask, people, me);
  if (ask.isClosing || me === null) return "";
  if (ask.about === me) return picked === null ? "جاوب بالسر، والربع يتوقعون" : "وصل جوابك، ننتظر التوقعات";
  return picked === null ? "وش تتوقع؟" : "وصل توقعك، ننتظر الباقين";
};

export const hasSpokenGuesses = ({ about, isAloud }: MatesView, people: PersonView[]) =>
  !isAloud && people.some(person => !person.isGone && person.id !== about && isByHand(person));

export const SPEAK_UP = "اللي بدون جوال يقول توقعه بصوته";

// why: with guesses said aloud nobody has missed it until the host has pressed the names.
export const nobodyGuessed = (ask: MatesView, people: PersonView[]) => {
  if (ask.isAloud) return `اسألوا ${nameOf(people, ask.about)} ليش`;
  return hasSpokenGuesses(ask, people) ? "ما أحد توقعها صح من جواله" : "ما أحد توقعها صح";
};

export const nobodyGuessedOnTv = (ask: MatesView, people: PersonView[]) =>
  ask.isAloud || hasSpokenGuesses(ask, people) ? "مين توقعها صح؟" : "ما أحد توقعها صح";

const aboutMe = (ask: MatesView, names: string[]): VerdictWords => {
  if (Object.keys(ask.guesses).length === 0) return { mood: "hello", title: "انكشف جوابك", detail: "قل لهم ليش" };
  if (names.length === 0) return { mood: "oops", title: "ما أحد عرفك!", detail: "قل لهم ليش هذا اختيارك" };
  return { mood: "cheer", title: "عرفوك!", detail: `اللي عرف جوابك: ${inWords(names)}` };
};

const outcomeOf = (ask: MatesView, me: string | null) => {
  if (me === null || ask.isAloud) return { mood: "hello", title: "انكشف الجواب" } as const;
  if (pointsOf(ask, me) > 0) return { mood: "cheer", title: "كفو عليك!" } as const;
  return { mood: "oops", title: ask.mine === null ? "فاتك التوقع" : "ما صابت" } as const;
};

// what: the line that ends a guess: whether I knew my friend, and who else did.
export const matesWords = (ask: MatesView, people: PersonView[], me: string | null): VerdictWords => {
  const names = namesOf(
    people,
    ask.awards.map(({ person }) => person)
  );
  if (ask.about === me && !ask.isAloud) return aboutMe(ask, names);
  return { ...outcomeOf(ask, me), detail: names.length === 0 ? nobodyGuessed(ask, people) : winnersText(names) };
};
