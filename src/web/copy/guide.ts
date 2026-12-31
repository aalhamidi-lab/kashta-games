import { hasBoards, type GameView, type Segment } from "#game/index.ts";
import { ALONE_POLL_GUIDE, HOST_GUIDE, PLAYER_GUIDE, SOLO_GUIDE, stepsIn } from "#web/copy/guides.ts";
import { hasGuests, isAlone, isOnOnePhone } from "#web/table/one-phone.ts";

type Table = Pick<GameView, "people">;

const KEEPS_PHONE = new Set<Segment>(["dish", "sure", "balloons", "whack", "globe", "search"]);

const FIRST_ONLY = "وأول واحد يلقاها كلها";
const EACH_ONE = "واللي يلقاها كلها";

// why: whoever has no phone answers before the answer is out, and nothing on the screen would tell them so in time.
const SAYS_IT = "اللي بدون جوال يقول جوابه قبل الكشف";
const GUEST_ANSWERS: Partial<Record<Segment, string>> = {
  quiz: SAYS_IT,
  verse: SAYS_IT,
  fast: SAYS_IT,
  prophet: SAYS_IT,
  word: SAYS_IT,
  line: SAYS_IT,
  land: SAYS_IT,
  recall: "اللي بدون جوال يقول الصور اللي يتذكرها قبل الكشف",
  sure: SAYS_IT,
  globe: "اللي بدون جوال يأشّر على الدولة في جوال غيره",
};

const forGuests = (segment: Segment, guide: string, isHost: boolean) => {
  // why: whoever has no phone plays after the others, so nobody can be the first to find every word.
  if (hasBoards(segment)) {
    return `${guide.replace(FIRST_ONLY, EACH_ONE)} واللي بدون جوال ياخذ دوره بعدكم من ${isHost ? "جوالك" : "جوال المدير"}.`;
  }
  const answer = GUEST_ANSWERS[segment];
  if (answer === undefined) return guide;
  // why: the others are paid for each picture, so whoever gives the points has to know when these ten are due.
  if (segment === "recall")
    return `${guide} ${answer}، ${isHost ? "وإذا جابها كلها اضغط اسمه ياخذ ١٠" : "وكلها بـ١٠"}.`;
  return `${guide} ${answer}، ${isHost ? "وإذا صح اضغط اسمه ياخذ ١٠" : "والصح بـ١٠"}.`;
};

const FOR_GUESTS = "اللي بدون جوال";

// why: a step about people without a phone is one more to read, and only a table that has some needs it.
const withoutGuests = (guide: string) => {
  const steps = stepsIn(guide).filter(step => !step.startsWith(FOR_GUESTS));
  return `${steps.join(". ")}.`;
};

const guideAmongPhones = (segment: Segment, view: Table, isHost: boolean) => {
  const guide = (isHost ? HOST_GUIDE : PLAYER_GUIDE)[segment];
  return hasGuests(view) ? forGuests(segment, guide, isHost) : withoutGuests(guide);
};

// what: how a segment is played, in the words of whoever holds this phone.
export const guideFor = (segment: Segment, view: Pick<GameView, "people" | "isHost">, isSolo: boolean) => {
  if (segment === "poll" && isAlone(view)) return ALONE_POLL_GUIDE;
  if (!view.isHost || (!isSolo && !isOnOnePhone(view))) return guideAmongPhones(segment, view, view.isHost);
  // why: whoever plays alone passes the phone to nobody, and only wants to know what to do with it.
  return (isAlone(view) && KEEPS_PHONE.has(segment) ? PLAYER_GUIDE : SOLO_GUIDE)[segment];
};

// why: an evening is planned before anyone has arrived, and its host asks how it goes with everyone there.
export const eveningGuideFor = (segment: Segment, isSolo: boolean, isHost: boolean) => {
  if (isSolo) return SOLO_GUIDE[segment];
  return (isHost ? HOST_GUIDE : PLAYER_GUIDE)[segment];
};

// why: a television speaks to the whole room, and when there is one phone the room plays around it.
export const roomGuideFor = (segment: Segment, view: Table) => {
  if (segment === "poll" && isAlone(view)) return ALONE_POLL_GUIDE;
  return isOnOnePhone(view) ? SOLO_GUIDE[segment] : guideAmongPhones(segment, view, false);
};
