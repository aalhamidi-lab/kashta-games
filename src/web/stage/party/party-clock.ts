import { DESCRIBE_SECONDS, GUESS_SECONDS, VOTE_SECONDS, type OutsiderView } from "#game/index.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import type { PartyView } from "#web/stage/party/party-words.ts";

const secondsFor = (stage: PartyView) => {
  if (stage.kind === "taboo") return DESCRIBE_SECONDS;
  return stage.step === "voting" ? VOTE_SECONDS : GUESS_SECONDS;
};

export const partyClock = (stage: PartyView) =>
  stage.endsAt === null ? null : { startsAt: stage.endsAt - secondsFor(stage) * 1000, endsAt: stage.endsAt };

const NOTE = { cards: "شوفوا كلماتكم", voting: "التصويت", guessing: "الكلمة الأخيرة", done: "النتائج" } as const;

const outsiderNote = ({ step, pair, total }: OutsiderView) => {
  if (step !== "asking") return NOTE[step];
  return pair < total ? `سؤال ${arabicNumber(pair + 1)} من ${arabicNumber(total)}` : "خلصت الأسئلة";
};

export const partyNote = (stage: PartyView) =>
  stage.kind === "outsider" ? outsiderNote(stage) : `${arabicNumber(stage.no)} من ${arabicNumber(stage.total)}`;
