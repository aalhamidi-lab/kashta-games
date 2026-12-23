import { signed } from "#web/stage/awards.ts";
import { useHandAwards } from "#web/stage/use-hand-awards.ts";
import { useTable } from "#web/table/use-table.ts";
import { Button } from "#web/ui/button.tsx";
import { Face } from "#web/ui/face.tsx";
import { Icon } from "#web/ui/icon.tsx";

import styles from "#web/stage/hand-awards.module.css";

const FULL = 10;

// why: whoever has no phone answers out loud, so the host gives them the points by hand.
export const HandAwards = () => {
  const { isSolo } = useTable();
  const { guests, give, takeBack } = useHandAwards();
  return guests.length === 0 ? null : (
    <section className={styles.panel}>
      <h3 className={styles.title}>
        {isSolo ? "مين جاوب صح؟ اضغط اسمه وله ١٠" : "اللي بدون جوال وجاوب صح، اضغط اسمه وله ١٠"}
      </h3>
      <div className={styles.names}>
        {guests.map(({ id, name, face, isGiven }) => (
          <Button key={id} size="small" tone={isGiven ? "sun" : "salt"} disabled={isGiven} onClick={() => give(id)}>
            <Face face={face} size={30} />
            {isGiven ? `${name} ${signed(FULL)}` : name}
          </Button>
        ))}
      </div>
      {takeBack && (
        <Button size="small" tone="plain" onClick={takeBack}>
          <Icon name="undo" />
          تراجع
        </Button>
      )}
    </section>
  );
};
