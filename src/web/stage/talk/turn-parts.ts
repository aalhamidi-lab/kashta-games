import { secondsToTalk, type GameView, type PersonView, type TurnView } from "#game/index.ts";
import { counted, TURNS } from "#web/copy/arabic.ts";

const SECOND_MS = 1000;

const thanks = ({ deck, average }: TurnView) => {
  if (deck === "hello") return "حيّ الله";
  return average === null ? "شكرًا يا" : "متوسط تقييم";
};

// what: the line above the speaker's name, which goes on into the name.
export const turnCaption = (turn: TurnView, isMine: boolean) => {
  switch (turn.phase) {
    case "ready":
      return isMine ? "جاك الدور يا" : "الدور على";
    case "talking":
      return isMine ? "تكلّم، الكل يسمعك" : "اسمعوا لـ";
    case "rating":
      return isMine ? "الربع يقيّمونك الحين" : "كم تعطون";
    case "done":
      return thanks(turn);
  }
};

// why: everyone sees that turns are shared equally, and whoever still waits knows theirs is coming.
export const lapText = ({ phase, left }: TurnView) =>
  phase === "done" && left > 0 ? `باقي ${counted(left, TURNS)}` : null;

export const turnClock = ({ deck, phase, endsAt }: TurnView, settings: GameView["settings"]) => {
  const seconds = phase === "talking" ? secondsToTalk(deck, settings) : settings.rateSeconds;
  return endsAt === null ? null : { startsAt: endsAt - seconds * SECOND_MS, endsAt };
};

export const ratersIn = (turn: TurnView, people: PersonView[]) => {
  const rated = new Set(turn.rated);
  return people
    .filter(({ id }) => turn.raters.includes(id) || rated.has(id))
    .map(({ id, face, name }) => ({ id, face, name, hasRated: rated.has(id) }));
};

// what: what to do with the card, for the decks where the card alone does not say it.
export const leadOf = ({ deck }: TurnView) => (deck === "hello" ? "قل اسمك، وجاوب بجملة" : null);

// why: in the other two decks nobody earns anything, so nothing waits for whoever would rather not speak.
export const isInLap = ({ deck }: TurnView) => deck !== "hello" && deck !== "kind";
