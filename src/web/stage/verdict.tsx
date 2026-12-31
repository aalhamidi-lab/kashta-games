import type { RoundKind, RoundView } from "#game/index.ts";
import { pointsOf } from "#web/stage/awards.ts";
import { BESIDE } from "#web/stage/beside.ts";
import { dishWords } from "#web/stage/dish/dish-words.ts";
import { globeWords } from "#web/stage/globe/globe-words.ts";
import { HandAwards } from "#web/stage/hand-awards.tsx";
import { matesWords } from "#web/stage/mates/mates-words.ts";
import { isWithoutFaces } from "#web/stage/plain-faces.ts";
import { searchVerdict } from "#web/stage/search/search-verdict.ts";
import { ReckoningRow } from "#web/stage/sure/reckoning-row.tsx";
import { sureWords } from "#web/stage/sure/sure-words.ts";
import { nextIn, playerOf } from "#web/stage/turn/turn-call.ts";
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

// why: the endings of a verse say by themselves where they stand, and the card must not hide them.
const tellsOrigins = (ask: AnswerView) => "origins" in ask && ask.origins.length > 0;

// why: no clowning beside a verse, nor beside the name of a prophet.
const calmFor = (segment: RoundKind, ask: AnswerView) => {
  if (segment === "prophet") return "segment-prophet";
  return isWithoutFaces(ask) ? "segment-verse" : null;
};

const shapeOf = (ask: AnswerView) => {
  if (tellsOrigins(ask)) return "slim";
  return BESIDE.has(ask.kind) ? "beside" : null;
};

export const Verdict = ({ round, ask, awarding }: VerdictProps) => {
  const { segment } = round;
  const next = nextIn(round);
  const { isSolo } = useTable();
  const view = useView();
  const { people, me } = view;
  const hasNames = awarding.guests.length > 0;
  const reference = "reference" in ask && !tellsOrigins(ask) ? ask.reference : "";
  const player = playerOf(ask);
  // why: alone, or when one phone goes around, there is only one result, and the card itself tells it.
  const isReckoned = ask.kind === "sure" && ask.player === null && ask.awards.length > 1 && !hasNames;
  const wordsFor = () => {
    // why: one phone has nobody of its own to praise, only names to press.
    if (isSolo && hasNames) return null;
    // why: a phone that goes around speaks to everyone, so it calls each player by name.
    const reader = player !== null && isPassedAround(view) ? null : me;
    if (ask.kind === "dish") return dishWords(ask, people);
    if (ask.kind === "globe") return globeWords(ask, { people, me: reader, next });
    if (ask.kind === "search") return searchVerdict(ask, { people, me: reader, next });
    if (ask.kind === "mates") return matesWords(ask, people, me);
    if (ask.kind === "sure") return sureWords(ask, { people, me: reader, next, isReckoned });
    return verdictWords(ask, { people, me, segment, isSolo });
  };
  const words = wordsFor();
  const isBeside = BESIDE.has(ask.kind);
  return (
    <VerdictCard
      words={words}
      points={pointsOf(ask, player ?? me)}
      calm={calmFor(segment, ask)}
      reference={reference}
      shape={shapeOf(ask)}
      names={
        hasNames ? (
          <HandAwards awarding={awarding} place={words === null && !isBeside ? "card" : "beside"} />
        ) : (
          isReckoned && <ReckoningRow ask={ask} />
        )
      }
    />
  );
};
