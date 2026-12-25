import type { RoundView } from "#game/index.ts";
import { HandAwards } from "#web/stage/hand-awards.tsx";
import { playerOf } from "#web/stage/turn/turn-call.ts";
import { useHandAwards } from "#web/stage/use-hand-awards.ts";
import type { AnswerView } from "#web/stage/verdict-words.ts";
import { Verdict } from "#web/stage/verdict.tsx";
import { Waiting } from "#web/stage/waiting.tsx";

// what: stands under every question: who is still answering, and then who was right.
export const AskEnd = ({ round, ask }: { round: RoundView; ask: AnswerView }) => {
  const awarding = useHandAwards();
  if (ask.isRevealed) return <Verdict round={round} ask={ask} awarding={awarding} />;
  // why: only one person picks a letter, and their name is already on top.
  if (ask.kind === "dish") return null;
  return (
    <>
      {awarding.guests.length > 0 && <HandAwards awarding={awarding} />}
      {playerOf(ask) === null && <Waiting ask={ask} />}
    </>
  );
};
