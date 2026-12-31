import { Button } from "#web/ui/button.tsx";
import { Icon } from "#web/ui/icon.tsx";

import styles from "#web/stage/party/tale.module.css";

interface TrueOrNotProps {
  label: string;
  hints?: [ifTrue: string, ifNot: string];
  onChoose: (isTrue: boolean) => void;
}

export const TrueOrNot = ({ label, hints, onChoose }: TrueOrNotProps) => (
  <div className={styles.pair} role="group" aria-label={label}>
    <Button className={styles.true} onClick={() => onChoose(true)}>
      <Icon name="check" />
      <b>صدق</b>
      {hints !== undefined && <span>{hints[0]}</span>}
    </Button>
    <Button className={styles.made} onClick={() => onChoose(false)}>
      <Icon name="close" />
      <b>هياط</b>
      {hints !== undefined && <span>{hints[1]}</span>}
    </Button>
  </div>
);
