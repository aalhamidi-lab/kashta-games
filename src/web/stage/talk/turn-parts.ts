import type { GameView, PersonView, TurnView } from "#game/index.ts";
import { counted, TURNS } from "#web/copy/arabic.ts";

const SECOND_MS = 1000;

// what: the line above the speaker's name, which goes on into the name.
export const turnCaption = ({ phase, average }: TurnView, isMine: boolean) => {
  switch (phase) {
    case "ready":
      return isMine ? "جاك الدور يا" : "الدور على";
    case "talking":
      return isMine ? "تكلّم، الكل يسمعك" : "اسمعوا لـ";
    case "rating":
      return isMine ? "الربع يقيّمونك الحين" : "كم تعطون";
    case "done":
      return average === null ? "شكرًا يا" : "متوسط تقييم";
  }
};

// why: everyone sees that turns are shared equally, and whoever still waits knows theirs is coming.
export const lapText = ({ left }: TurnView) => (left === 0 ? "الكل أخذ دوره" : `باقي ${counted(left, TURNS)}`);

export const turnClock = ({ phase, endsAt }: TurnView, { talkSeconds, rateSeconds }: GameView["settings"]) => {
  const seconds = phase === "talking" ? talkSeconds : rateSeconds;
  return endsAt === null ? null : { startsAt: endsAt - seconds * SECOND_MS, endsAt };
};

export const ratersIn = (turn: TurnView, people: PersonView[]) => {
  const rated = new Set(turn.rated);
  return people
    .filter(({ id }) => turn.raters.includes(id) || rated.has(id))
    .map(({ id, face, name }) => ({ id, face, name, hasRated: rated.has(id) }));
};
