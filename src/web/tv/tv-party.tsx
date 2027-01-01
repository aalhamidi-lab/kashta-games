import type { PartyView } from "#web/table/party-view.ts";
import { TvBluff } from "#web/tv/tv-bluff.tsx";
import { TvBomb } from "#web/tv/tv-bomb.tsx";
import { TvDial } from "#web/tv/tv-dial.tsx";
import { TvFunny } from "#web/tv/tv-funny.tsx";
import { TvOutsider } from "#web/tv/tv-outsider.tsx";
import { TvSketch } from "#web/tv/tv-sketch.tsx";
import { TvTaboo } from "#web/tv/tv-taboo.tsx";
import { TvTale } from "#web/tv/tv-tale.tsx";

export const TvParty = ({ stage }: { stage: PartyView }) => {
  switch (stage.kind) {
    case "bluff":
      return <TvBluff bluff={stage} />;
    case "bomb":
      return <TvBomb bomb={stage} />;
    case "dial":
      return <TvDial dial={stage} />;
    case "funny":
      return <TvFunny funny={stage} />;
    case "outsider":
      return <TvOutsider game={stage} />;
    case "sketch":
      return <TvSketch sketch={stage} />;
    case "taboo":
      return <TvTaboo taboo={stage} />;
    case "tale":
      return <TvTale tale={stage} />;
  }
};
