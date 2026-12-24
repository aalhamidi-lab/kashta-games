import type { RoundKind } from "#game/index.ts";
import { quotesVerse } from "#web/copy/mushaf.ts";
import { pointsOf } from "#web/stage/awards.ts";
import { VerdictCard } from "#web/stage/verdict-card.tsx";
import { verdictWords, type AnswerView } from "#web/stage/verdict-words.ts";
import { useTable, useView } from "#web/table/use-table.ts";

interface VerdictProps {
  ask: AnswerView;
  segment: RoundKind;
  reference?: string;
}

export const Verdict = ({ ask, segment, reference = "" }: VerdictProps) => {
  const { isSolo } = useTable();
  const { people, me } = useView();
  const words = verdictWords(ask, { people, me, segment, isSolo });
  const isVerse = segment === "verse" || quotesVerse(reference) || (ask.kind === "choice" && quotesVerse(ask.text));
  return <VerdictCard words={words} points={pointsOf(ask, me)} isVerse={isVerse} reference={reference} />;
};
