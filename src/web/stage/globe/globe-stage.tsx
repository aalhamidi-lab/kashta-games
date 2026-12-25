import type { GlobeView } from "#game/index.ts";
import { Globe } from "#web/globe/globe.tsx";
import { AimButton } from "#web/stage/globe/aim-button.tsx";
import { goalFor, marksOn } from "#web/stage/globe/on-globe.ts";
import { Pins } from "#web/stage/globe/pins.tsx";
import { useAim } from "#web/stage/globe/use-aim.ts";
import { useView } from "#web/table/use-table.ts";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/stage/globe/globe-stage.module.css";
import stage from "#web/stage/stage.module.css";

export const GlobeStage = ({ ask }: { ask: GlobeView }) => {
  const { me } = useView();
  const { lit, isSent, send, point } = useAim(ask);
  const { text, player, canPlay, isRevealed } = ask;
  return (
    <>
      <div className={cx(stage.card, styles.card)}>
        <h2 className={styles.question}>{text}</h2>
      </div>
      <div className={cx(stage.answer, styles.window)} data-answer={isRevealed ? "" : undefined}>
        <Globe
          marks={marksOn(ask, lit)}
          goal={goalFor(ask, person => person === (player ?? me))}
          lit={lit}
          onPick={point}
        >
          <Pins ask={ask} />
        </Globe>
      </div>
      {canPlay && !isRevealed && (
        <AimButton isAimed={lit !== null} isSent={isSent} isOff={ask.isClosing} onSend={() => void send()} />
      )}
    </>
  );
};
