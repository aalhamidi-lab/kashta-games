import type { RoundView } from "#game/index.ts";
import { quotesVerse } from "#web/copy/mushaf.ts";
import { pointsOf } from "#web/stage/awards.ts";
import { dishWords } from "#web/stage/dish/dish-words.ts";
import { globeWords } from "#web/stage/globe/globe-words.ts";
import { HandAwards } from "#web/stage/hand-awards.tsx";
import { matesWords } from "#web/stage/mates/mates-words.ts";
import { sureWords } from "#web/stage/sure/sure-words.ts";
import { playerOf } from "#web/stage/turn/turn-call.ts";
import type { HandAwarding } from "#web/stage/use-hand-awards.ts";
import { VerdictCard } from "#web/stage/verdict-card.tsx";
import { verdictWords, type AnswerView } from "#web/stage/verdict-words.ts";
import { isPassedAround } from "#web/table/one-phone.ts";
import { useTable, useView } from "#web/table/use-table.ts";

interface VerdictProps {
  round: RoundView;
  ask: AnswerView;
  awarding: HandAwarding;
}

export const Verdict = ({ round: { segment, queue }, ask, awarding }: VerdictProps) => {
  const { isSolo } = useTable();
  const view = useView();
  const { people, me } = view;
  const hasNames = awarding.guests.length > 0;
  const { text, reference } = "reference" in ask ? ask : { text: "", reference: "" };
  const player = playerOf(ask);
  const wordsFor = () => {
    // why: one phone has nobody of its own to praise, only names to press.
    if (isSolo && hasNames) return null;
    // why: a phone that goes around speaks to everyone, so it calls each player by name.
    const reader = player !== null && isPassedAround(view) ? null : me;
    if (ask.kind === "dish") return dishWords(ask, people);
    if (ask.kind === "globe") return globeWords(ask, { people, me: reader, next: queue[0] });
    if (ask.kind === "mates") return matesWords(ask, people, me);
    if (ask.kind === "sure") return sureWords(ask, { people, me: reader, next: queue[0] });
    return verdictWords(ask, { people, me, segment, isSolo });
  };
  const words = wordsFor();
  return (
    <VerdictCard
      words={words}
      points={pointsOf(ask, player ?? me)}
      isVerse={segment === "verse" || quotesVerse(text) || quotesVerse(reference)}
      reference={reference}
      isBeside={ask.kind === "globe"}
      names={hasNames ? <HandAwards awarding={awarding} place={words === null ? "card" : "beside"} /> : null}
    />
  );
};
