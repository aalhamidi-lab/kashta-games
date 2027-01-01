import type { DialView, SketchView } from "#game/index.ts";
import { DeclineButton } from "#web/stage/decline-button.tsx";
import { nameOf } from "#web/stage/party/party-words.ts";
import { useView } from "#web/table/use-table.ts";
import { Button } from "#web/ui/button.tsx";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/stage/party/party.module.css";

interface TurnCardProps {
  stage: SketchView | DialView;
  person: string;
  own: string;
  others: string;
  hint: string;
  onStart: () => void;
}

// what: whose turn it is, and the button that starts it on the phone in their hand.
export const TurnCard = ({ stage, person, own, others, hint, onStart }: TurnCardProps) => {
  const { people, me } = useView();
  const name = nameOf(people, person);
  const isHandedOver = stage.isMyTurn && person !== me;
  const title = isHandedOver ? `عطوا ${name} الجوال` : `${others} ${name}`;
  return (
    <>
      <div className={styles.pass}>
        <Face face={people.find(({ id }) => id === person)?.face ?? 0} isLively />
        <h2 className={styles.big}>{person === me ? own : title}</h2>
        <p className={styles.hint}>{hint}</p>
      </div>
      {stage.isMyTurn && (
        <Button tone="ink" size="big" isWide onClick={onStart}>
          {isHandedOver ? `أنا ${name}، ابدأ` : "ابدأ"}
        </Button>
      )}
      <DeclineButton person={person} stage={stage.id} />
    </>
  );
};
