import type { BombView } from "#game/index.ts";
import { bombGains } from "#web/stage/party/bomb-words.ts";
import { useView } from "#web/table/use-table.ts";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/stage/party/bomb.module.css";

export const BombGains = ({ bomb }: { bomb: BombView }) => {
  const { people, me } = useView();
  return (
    <ul className={styles.gains} aria-label="نقاط هذي القنبلة">
      {bombGains(bomb, { people, me }).map(({ person: { id, name, face }, text, gain }) => (
        <li key={id} className={styles.gain}>
          <Face face={face} />
          <b>{name}</b>
          <span>{text}</span>
          <strong dir="ltr">{gain}</strong>
        </li>
      ))}
    </ul>
  );
};
