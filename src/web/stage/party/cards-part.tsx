import type { OutsiderView } from "#game/index.ts";
import { PartyFaces } from "#web/stage/party/party-faces.tsx";
import { PassPhone } from "#web/stage/party/pass-phone.tsx";
import { Peek } from "#web/stage/party/peek.tsx";
import { SecretCard } from "#web/stage/party/secret-card.tsx";
import { useSecret } from "#web/stage/party/use-secret.ts";
import { Button } from "#web/ui/button.tsx";

import styles from "#web/stage/party/party.module.css";
import stage from "#web/stage/stage.module.css";

export const CardsPart = ({ game }: { game: OutsiderView }) => {
  const { reader, card, isPassedOn, open, close } = useSecret(game);
  if (reader === null) {
    return (
      <>
        <Peek game={game} />
        <p role="status" className={stage.status}>
          ننتظر الباقين يشوفون كلمتهم
        </p>
        <PartyFaces label="اللي شافوا كلمتهم" waitedFor={game.order} done={game.seen} />
      </>
    );
  }
  if (card !== null) {
    return (
      <>
        <SecretCard card={card} topic={game.topic} />
        <Button tone="ink" size="big" isWide onClick={close}>
          فهمت، خبّها
        </Button>
      </>
    );
  }
  if (isPassedOn) return <PassPhone person={reader} hint="شوف الكلمة لحالك ولا تورّيها أحد" onReady={open} />;
  return (
    <div className={styles.pass}>
      <h2 className={styles.big}>كلمتك جاهزة</h2>
      <p className={styles.hint}>شوفها لحالك ولا تورّيها أحد</p>
      <Button tone="ink" size="big" isWide onClick={open}>
        ورّني كلمتي
      </Button>
    </div>
  );
};
