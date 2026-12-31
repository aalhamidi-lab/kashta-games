import type { OutsiderView } from "#game/index.ts";
import { PartyFaces } from "#web/stage/party/party-faces.tsx";
import { PassPhone } from "#web/stage/party/pass-phone.tsx";
import { Suspects } from "#web/stage/party/suspects.tsx";
import { useVote } from "#web/stage/party/use-vote.ts";

import stage from "#web/stage/stage.module.css";

export const VotePart = ({ game }: { game: OutsiderView }) => {
  const { voter, isCovered, uncover, vote, lean } = useVote(game);
  if (voter !== null && isCovered) {
    return <PassPhone person={voter} hint="صوّت بالسر على اللي تشك فيه" onReady={uncover} />;
  }
  if (voter !== null) return <Suspects key={voter} voter={voter} order={game.order} onVote={vote} onLean={lean} />;
  return (
    <>
      <p role="status" className={stage.status}>
        ننتظر باقي الأصوات
      </p>
      <PartyFaces label="اللي صوّتوا" waitedFor={game.order} done={game.voted} />
    </>
  );
};
