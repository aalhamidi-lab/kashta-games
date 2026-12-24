import { useView } from "#web/table/use-table.ts";
import { TvClosing } from "#web/tv/tv-closing.tsx";
import { TvIntro } from "#web/tv/tv-intro.tsx";
import { TvResults } from "#web/tv/tv-results.tsx";
import { TvRound } from "#web/tv/tv-round.tsx";
import { TvTalk } from "#web/tv/tv-talk.tsx";

export const TvStage = () => {
  const { stage, segment } = useView();
  if (stage === null) return <TvIntro key={segment} segment={segment} />;
  if (stage.kind === "turn") return <TvTalk key={stage.id} turn={stage} />;
  if (stage.kind === "closing") return <TvClosing key={stage.id} closing={stage} />;
  return stage.isOver ? <TvResults key={stage.id} round={stage} /> : <TvRound key={stage.id} round={stage} />;
};
