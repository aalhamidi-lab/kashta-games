import type { RoundKind } from "#game/index.ts";
import { HandAwards } from "#web/stage/hand-awards.tsx";
import { useHandAwards } from "#web/stage/use-hand-awards.ts";
import type { AnswerView } from "#web/stage/verdict-words.ts";
import { Verdict } from "#web/stage/verdict.tsx";
import { Waiting } from "#web/stage/waiting.tsx";

// what: stands under every question: who is still answering, and then who was right.
export const AskEnd = ({ ask, segment }: { ask: AnswerView; segment: RoundKind }) => {
  const awarding = useHandAwards();
  if (ask.isRevealed) return <Verdict ask={ask} segment={segment} awarding={awarding} />;
  return (
    <>
      {awarding.guests.length > 0 && <HandAwards awarding={awarding} />}
      <Waiting ask={ask} />
    </>
  );
};
