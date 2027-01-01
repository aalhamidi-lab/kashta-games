import {
  AIM_SECONDS,
  CHOOSE_SECONDS,
  DESCRIBE_SECONDS,
  GUESS_SECONDS,
  HINT_SECONDS,
  JUDGE_SECONDS,
  SKETCH_SECONDS,
  TELL_SECONDS,
  VOTE_SECONDS,
  WRITE_SECONDS,
  type BluffView,
  type BombView,
  type DialView,
  type FunnyView,
  type OutsiderView,
  type SketchView,
  type TabooView,
  type TaleView,
} from "#game/index.ts";
import { arabicNumber } from "#web/copy/arabic.ts";

type Clocked = OutsiderView | TabooView | BluffView | FunnyView | TaleView | SketchView | DialView;

const secondsFor = (stage: Clocked) => {
  switch (stage.kind) {
    case "taboo":
      return DESCRIBE_SECONDS;
    case "sketch":
      return SKETCH_SECONDS;
    case "dial":
      return stage.step === "hinting" ? HINT_SECONDS : AIM_SECONDS;
    case "tale":
      return stage.step === "telling" ? TELL_SECONDS : JUDGE_SECONDS;
    case "outsider":
      return stage.step === "voting" ? VOTE_SECONDS : GUESS_SECONDS;
    case "bluff":
    case "funny":
      return stage.step === "writing" ? WRITE_SECONDS : CHOOSE_SECONDS;
  }
};

export const partyClock = (stage: Clocked) =>
  stage.endsAt === null ? null : { startsAt: stage.endsAt - secondsFor(stage) * 1000, endsAt: stage.endsAt };

const NOTE = { cards: "شوفوا كلماتكم", voting: "التصويت", guessing: "اختيار الكلمة", done: "النتائج" } as const;

const outsiderNote = ({ step, pair, total }: OutsiderView) => {
  if (step !== "asking") return NOTE[step];
  return pair < total ? `سؤال ${arabicNumber(pair + 1)} من ${arabicNumber(total)}` : "خلصت الأسئلة";
};

export const partyNote = (stage: Clocked | BombView) =>
  stage.kind === "outsider" ? outsiderNote(stage) : `${arabicNumber(stage.no)} من ${arabicNumber(stage.total)}`;
