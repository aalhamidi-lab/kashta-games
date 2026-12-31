import type { OpenLap } from "#game/index.ts";
import { leftText } from "#web/copy/laps.ts";
import { SEGMENT_NAME } from "#web/copy/segments.ts";
import { useAct, useView } from "#web/table/use-table.ts";
import { Button } from "#web/ui/button.tsx";
import { ConfirmButton } from "#web/ui/confirm-button.tsx";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/host/lap-card.module.css";

interface LapCardProps {
  lap: OpenLap;
  onResume: () => void;
}

export const LapCard = ({ lap, onResume }: LapCardProps) => {
  const { people } = useView();
  const act = useAct();
  const { segment, waiting } = lap;
  return (
    <section className={styles.card}>
      <h3 className={styles.title}>{`«${SEGMENT_NAME[segment]}»: ${leftText(lap)}`}</h3>
      <ul>
        {people
          .filter(({ id }) => waiting.includes(id))
          .map(({ id, name, face, hasPhone, isHere }) => (
            <li key={id} className={styles.person}>
              <Face face={face} size={40} isAway={hasPhone && !isHere} />
              <span className={styles.name}>{name}</span>
              <ConfirmButton
                size="small"
                question="أكيد؟"
                onConfirm={() => void act({ type: "excuse", segment, person: id })}
              >
                مو موجود
              </ConfirmButton>
            </li>
          ))}
      </ul>
      <Button tone="sun" onClick={onResume}>
        كمّلوها
      </Button>
    </section>
  );
};
