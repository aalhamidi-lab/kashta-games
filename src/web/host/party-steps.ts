import type { OutsiderView, TabooView } from "#game/index.ts";
import type { Step, Steps } from "#web/host/step.ts";

const again: Steps = { main: { label: "جولة ثانية", command: { type: "startRound" } } };

const stopOf = (round: string): Step => ({ label: "أوقف", command: { type: "stopRound", round } });

const askingSteps = ({ id: game, turn, pair }: OutsiderView): Steps => {
  const toVote = { type: "push", game, step: "asking" } as const;
  return turn === null
    ? {
        main: { label: "صوّتوا", command: toVote },
        others: [{ label: "لفّة أسئلة ثانية", command: { type: "askMore", game } }],
      }
    : {
        main: { label: "السؤال الجاي", command: { type: "nextPair", game, pair } },
        others: [{ label: "صوّتوا الحين", command: toVote }],
      };
};

const PUSH = { cards: "ابدأ الأسئلة", voting: "اقفل التصويت", guessing: "اكشف الكلمة" } as const;

export const outsiderSteps = (view: OutsiderView): Steps => {
  const { id: game, step } = view;
  if (step === "done") return again;
  const stop = stopOf(game);
  if (step === "asking") return { ...askingSteps(view), stop };
  // why: everyone goes on by themselves here, so this only leaves behind whoever is not coming.
  return { main: { label: PUSH[step], command: { type: "push", game, step }, isAsked: true }, stop };
};

export const tabooSteps = ({ id: game, step, no, next }: TabooView): Steps => {
  const stop = stopOf(game);
  const push = { type: "push", game, step: `${step}${no}` } as const;
  switch (step) {
    case "ready": {
      const others: Step[] = next === null ? [] : [{ label: "غيّر الواصف", command: { type: "passSpeaker", game, no } }];
      return { main: { label: "ابدأ", command: { type: "describe", game, no } }, others, stop };
    }
    case "talking":
      return { main: { label: "أنهِ الدور", command: push, isAsked: true }, stop };
    case "said":
      return { main: { label: next === null ? "النتائج" : "اللي بعده", command: push }, stop };
    case "over":
      return again;
  }
};
