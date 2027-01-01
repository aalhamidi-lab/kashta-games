import { isPartyView } from "#web/table/party-view.ts";
import { useView } from "#web/table/use-table.ts";
import { TvClosing } from "#web/tv/tv-closing.tsx";
import { TvIntro } from "#web/tv/tv-intro.tsx";
import { TvParty } from "#web/tv/tv-party.tsx";
import { TvResults } from "#web/tv/tv-results.tsx";
import { TvRound } from "#web/tv/tv-round.tsx";
import { TvTalk } from "#web/tv/tv-talk.tsx";
import { TvTitles } from "#web/tv/tv-titles.tsx";

export const TvStage = () => {
  const { stage, segment } = useView();
  if (stage === null) return <TvIntro key={segment} segment={segment} />;
  if (stage.kind === "turn") return <TvTalk key={stage.id} turn={stage} />;
  if (stage.kind === "titles") return <TvTitles key={stage.id} titles={stage} />;
  if (stage.kind === "closing") return <TvClosing key={stage.id} closing={stage} />;
  if (isPartyView(stage)) return <TvParty key={stage.id} stage={stage} />;
  return stage.isOver ? <TvResults key={stage.id} round={stage} /> : <TvRound key={stage.id} round={stage} />;
};
