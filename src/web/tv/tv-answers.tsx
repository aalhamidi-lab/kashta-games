import type { AskView } from "#game/index.ts";
import { isWithoutFaces } from "#web/stage/plain-faces.ts";
import { whoAnswered } from "#web/stage/who-answered.ts";
import { useView } from "#web/table/use-table.ts";
import { TvFaces } from "#web/tv/tv-faces.tsx";

interface TvAnswersProps {
  ask: AskView;
  isRace: boolean;
}

export const TvAnswers = ({ ask, isRace }: TvAnswersProps) => {
  const { people } = useView();
  // why: in a race the first right answer ends it, so whoever has answered while it goes on was wrong.
  const mark = isRace && !ask.isClosing ? "close" : "check";
  return <TvFaces label="اللي جاوبوا" people={whoAnswered(ask, people)} mark={mark} isPlain={isWithoutFaces(ask)} />;
};
