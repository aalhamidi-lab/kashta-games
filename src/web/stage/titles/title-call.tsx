import { titleWords } from "#web/copy/titles.ts";
import type { Titled } from "#web/stage/titles/use-titles.ts";
import { Art } from "#web/ui/art.tsx";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/stage/titles/title-call.module.css";

// what: the one whose title comes out right now.
export const TitleCall = ({ titled }: { titled: Titled }) => {
  const { title, reason } = titleWords(titled);
  const { name, face } = titled.who;
  return (
    <div className={styles.call}>
      <span className={styles.face}>
        <Art name="badge" className={styles.medal} />
        <Face face={face} />
      </span>
      <p className={styles.name}>{name}</p>
      <h1 className={styles.title}>{title}</h1>
      <p className={styles.reason}>{reason}</p>
    </div>
  );
};
