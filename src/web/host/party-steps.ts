import type { BluffView, BombView, FunnyView, GameView, OutsiderView, TabooView, TaleView } from "#game/index.ts";
import { againSteps } from "#web/host/again-steps.ts";
import { dialSteps, sketchSteps } from "#web/host/craft-steps.ts";
import { skipSteps } from "#web/host/skip-steps.ts";
import type { Step, Steps } from "#web/host/step.ts";
import type { PartyView } from "#web/table/party-view.ts";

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

const outsiderSteps = (view: OutsiderView): Steps => {
  const { id: game, step } = view;
  if (step === "done") return again;
  const stop = stopOf(game);
  if (step === "asking") return { ...askingSteps(view), stop };
  // why: everyone goes on by themselves here, so this only leaves behind whoever is not coming.
  return { main: { label: PUSH[step], command: { type: "push", game, step }, isAsked: true }, stop };
};

const tabooSteps = ({ id: game, step, no, next, speaker, mayMiss }: TabooView, view: GameView): Steps => {
  const stop = stopOf(game);
  const push = { type: "push", game, step: `${step}${no}` } as const;
  switch (step) {
    case "ready": {
      const change: Step = { label: "غيّر الواصف", command: { type: "passSpeaker", game, no } };
      return {
        main: { label: "ابدأ", command: { type: "describe", game, no } },
        others: skipSteps(change, { stage: game, person: speaker, mayMiss, isLast: next === null }),
        stop,
      };
    }
    case "talking":
      return { main: { label: "أنهِ الدور", command: push, isAsked: true }, stop };
    case "said":
      return { main: { label: next === null ? "النتائج" : "اللي بعده", command: push }, stop };
    case "over":
      return againSteps(view, "جولة ثانية", { type: "startRound" });
  }
};

const bombSteps = ({ id: game, step, no, total, turn, holder, right }: BombView, me: string | null): Steps => {
  const stop = stopOf(game);
  const push = { type: "push", game, step: `${step}${no}` } as const;
  switch (step) {
    case "ready":
      return { main: { label: "ولّعها", command: push }, stop };
    case "burning":
      return {
        main: {
          label: "مرّرها للي بعده",
          command: { type: "passBomb", game, turn },
          isAsked: true,
          // why: a host who holds it, and whoever was just wrong, cannot get rid of it this way.
          isOff: holder === me || right !== null,
        },
        stop,
      };
    case "boom":
      return { main: { label: no < total ? "القنبلة الجاية" : "النتائج", command: push }, stop };
    case "over":
      return again;
  }
};

const isMixing = (view: BluffView | FunnyView) => view.kind === "bluff" && view.isMixing;

const bluffSteps = (view: BluffView | FunnyView): Steps => {
  const { kind, id: game, step, no, total } = view;
  const following = kind === "bluff" ? "السؤال الجاي" : "الموقف الجاي";
  const stop = stopOf(game);
  const push = { type: "push", game, step: `${step}${no}` } as const;
  switch (step) {
    case "writing":
      return { main: { label: "اقفل الكتابة", command: push, isAsked: true, isOff: isMixing(view) }, stop };
    case "checking":
      return { main: { label: "اعرضها للكل", command: push }, stop };
    case "choosing":
      return {
        main: { label: "اقفل الاختيار", command: push, isAsked: true },
        others: [
          {
            label: kind === "bluff" ? "فيه جواب ما يناسب" : "فيه تكملة ما تناسب",
            question: kind === "bluff" ? "نبدّل السؤال للكل؟" : "نبدّل الموقف للكل؟",
            command: { type: "swap", game, no },
            isAsked: true,
          },
        ],
        stop,
      };
    case "shown":
      return { main: { label: no < total ? following : "النتائج", command: push }, stop };
    case "over":
      return again;
  }
};

const taleSteps = ({ id: game, step, no, next, teller, mayMiss, mayClose }: TaleView, view: GameView): Steps => {
  const stop = stopOf(game);
  const push = { type: "push", game, step: `${step}${no}` } as const;
  switch (step) {
    case "ready": {
      const change: Step = { label: "غيّر المتكلم", command: { type: "passSpeaker", game, no } };
      return {
        main: null,
        others: skipSteps(change, { stage: game, person: teller, mayMiss, isLast: next === null }),
        stop,
      };
    }
    case "telling":
      return { main: { label: "صوّتوا", command: push, isAsked: true }, stop };
    case "voting":
      return { main: { label: "اقفل التصويت", command: push, isAsked: true, isOff: !mayClose }, stop };
    case "shown":
      return { main: { label: next === null ? "النتائج" : "السالفة الجاية", command: push }, stop };
    case "over":
      return againSteps(view, "جولة ثانية", { type: "startRound" });
  }
};

export const partySteps = (stage: PartyView, view: GameView): Steps => {
  switch (stage.kind) {
    case "outsider":
      return outsiderSteps(stage);
    case "taboo":
      return tabooSteps(stage, view);
    case "bomb":
      return bombSteps(stage, view.me);
    case "bluff":
    case "funny":
      return bluffSteps(stage);
    case "tale":
      return taleSteps(stage, view);
    case "sketch":
      return sketchSteps(stage, view);
    case "dial":
      return dialSteps(stage, view);
  }
};
