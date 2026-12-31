import { useView } from "#web/table/use-table.ts";
import { TvBluff } from "#web/tv/tv-bluff.tsx";
import { TvBomb } from "#web/tv/tv-bomb.tsx";
import { TvClosing } from "#web/tv/tv-closing.tsx";
import { TvFunny } from "#web/tv/tv-funny.tsx";
import { TvIntro } from "#web/tv/tv-intro.tsx";
import { TvOutsider } from "#web/tv/tv-outsider.tsx";
import { TvResults } from "#web/tv/tv-results.tsx";
import { TvRound } from "#web/tv/tv-round.tsx";
import { TvTaboo } from "#web/tv/tv-taboo.tsx";
import { TvTale } from "#web/tv/tv-tale.tsx";
import { TvTalk } from "#web/tv/tv-talk.tsx";

export const TvStage = () => {
  const { stage, segment } = useView();
  if (stage === null) return <TvIntro key={segment} segment={segment} />;
  if (stage.kind === "turn") return <TvTalk key={stage.id} turn={stage} />;
  if (stage.kind === "closing") return <TvClosing key={stage.id} closing={stage} />;
  if (stage.kind === "outsider") return <TvOutsider key={stage.id} game={stage} />;
  if (stage.kind === "taboo") return <TvTaboo key={stage.id} taboo={stage} />;
  if (stage.kind === "bomb") return <TvBomb key={stage.id} bomb={stage} />;
  if (stage.kind === "bluff") return <TvBluff key={stage.id} bluff={stage} />;
  if (stage.kind === "funny") return <TvFunny key={stage.id} funny={stage} />;
  if (stage.kind === "tale") return <TvTale key={stage.id} tale={stage} />;
  return stage.isOver ? <TvResults key={stage.id} round={stage} /> : <TvRound key={stage.id} round={stage} />;
};
