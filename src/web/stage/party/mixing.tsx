import type { BluffView } from "#game/index.ts";
import { PartyFaces } from "#web/stage/party/party-faces.tsx";
import { MIXING } from "#web/stage/party/party-words.ts";

import styles from "#web/stage/party/bluff.module.css";

export const Mixing = ({ bluff: { order, written } }: { bluff: BluffView }) => (
  <>
    <p className={styles.note} role="status">
      {MIXING}
    </p>
    <PartyFaces label="اللي كتبوا" waitedFor={order} done={written} />
  </>
);
