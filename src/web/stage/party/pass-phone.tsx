import { nameOf } from "#web/stage/party/party-words.ts";
import { useView } from "#web/table/use-table.ts";
import { Button } from "#web/ui/button.tsx";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/stage/party/party.module.css";

interface PassPhoneProps {
  person: string;
  hint: string;
  onReady: () => void;
}

// what: covers a secret until the phone is in the hand of whoever it is for.
export const PassPhone = ({ person, hint, onReady }: PassPhoneProps) => {
  const { people } = useView();
  const name = nameOf(people, person);
  return (
    <div className={styles.pass}>
      <Face face={people.find(({ id }) => id === person)?.face ?? 0} isLively />
      <h2 className={styles.big}>{`عطوا ${name} الجوال`}</h2>
      <p className={styles.hint}>{hint}</p>
      <Button tone="ink" size="big" isWide onClick={onReady}>
        {`أنا ${name}`}
      </Button>
    </div>
  );
};
