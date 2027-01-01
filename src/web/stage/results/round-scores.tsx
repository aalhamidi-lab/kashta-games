import type { RoundView } from "#game/index.ts";
import { SEGMENT_NAME } from "#web/copy/segments.ts";
import { ScoreLabel } from "#web/stage/results/score-label.tsx";
import { swingNote, swingText } from "#web/stage/sure/swing-words.ts";

export const RoundScores = ({ round }: { round: RoundView }) => (
  <ScoreLabel
    title="النتائج"
    subtitle={`بعد «${SEGMENT_NAME[round.segment]}»`}
    gains={round.gains}
    storyOf={person => swingText(round, person)}
    note={round.segment === "sure" ? swingNote(round) : null}
  />
);
