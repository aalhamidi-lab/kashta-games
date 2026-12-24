import type { RoundKind } from "#game/index.ts";
import { quotesVerse } from "#web/copy/mushaf.ts";
import { pointsOf } from "#web/stage/awards.ts";
import { HandAwards } from "#web/stage/hand-awards.tsx";
import type { HandAwarding } from "#web/stage/use-hand-awards.ts";
import { VerdictCard } from "#web/stage/verdict-card.tsx";
import { verdictWords, type AnswerView } from "#web/stage/verdict-words.ts";
import { useTable, useView } from "#web/table/use-table.ts";

interface VerdictProps {
  ask: AnswerView;
  segment: RoundKind;
  awarding: HandAwarding;
}

export const Verdict = ({ ask, segment, awarding }: VerdictProps) => {
  const { isSolo } = useTable();
  const { people, me } = useView();
  const hasNames = awarding.guests.length > 0;
  const { text, reference } = ask.kind === "choice" ? ask : { text: "", reference: "" };
  // why: one phone has nobody of its own to praise, only names to press.
  const words = isSolo && hasNames ? null : verdictWords(ask, { people, me, segment, isSolo });
  return (
    <VerdictCard
      words={words}
      points={pointsOf(ask, me)}
      isVerse={segment === "verse" || quotesVerse(text) || quotesVerse(reference)}
      reference={reference}
      names={hasNames ? <HandAwards awarding={awarding} place={words === null ? "card" : "beside"} /> : null}
    />
  );
};
