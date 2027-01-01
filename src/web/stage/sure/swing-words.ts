import { START_PURSE, type RoundView } from "#game/index.ts";
import { arabicNumber, counted, POINTS } from "#web/copy/arabic.ts";

type Swinging = Pick<RoundView, "swings" | "gains">;

// why: whoever won ten by one question may be left with five, and without this it looks as if points were lost.
export const swingNote = ({ swings = {}, gains }: Swinging) => {
  // why: whoever has no phone answers out loud, starts with nothing and loses nothing.
  const isEveryone = Object.keys(gains).every(person => person in swings);
  const who = isEveryone ? "كل واحد بدأ" : "اللي لعب من جواله بدأ";
  return `${who} الجولة ومعه ${arabicNumber(START_PURSE)}، والنتيجة هي اللي بقي بعد الكسب والخسارة.`;
};

export const leftText = (points: number) => `المركز الأول في الجولة: بقي معه ${counted(points, POINTS)}`;

// what: what somebody won and lost, when that is all there is behind what they are left with.
export const swingText = ({ swings, gains }: Swinging, person: string) => {
  const swing = swings?.[person];
  if (swing === undefined) return swings === undefined ? null : "جاوب بدون جوال، وبدأ من صفر";
  const { won, lost } = swing;
  // why: points that a host gave by hand, or that came from a round that was cut, are not part of this sum.
  if (START_PURSE + won - lost !== gains[person]) return null;
  if (won === 0) return lost === 0 ? null : `خسر ${arabicNumber(lost)}`;
  return lost === 0 ? `كسب ${arabicNumber(won)}` : `كسب ${arabicNumber(won)} وخسر ${arabicNumber(lost)}`;
};
