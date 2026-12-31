import { useState } from "react";

import { MeSheet } from "#web/room/me-sheet.tsx";
import { useMe } from "#web/table/use-table.ts";
import { Button } from "#web/ui/button.tsx";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/room/my-character.module.css";

// why: chance deals the characters, and nobody guesses that a small picture in the corner is there to be pressed.
export const MyCharacter = () => {
  const me = useMe();
  const [isOpen, setIsOpen] = useState(false);
  return me === null ? null : (
    <section className={styles.card}>
      <Face face={me.face} size={48} />
      <p className={styles.words}>
        {me.name}
        <small>اسمك وشخصيتك</small>
      </p>
      <Button tone="sun" size="small" onClick={() => setIsOpen(true)}>
        عدّلهم
      </Button>
      {isOpen && <MeSheet me={me} onClose={() => setIsOpen(false)} />}
    </section>
  );
};
