import { KEY_LENGTH } from "#protocol/codes.ts";
import { useLockedDoor } from "#web/room/use-locked-door.ts";
import { Button } from "#web/ui/button.tsx";

import styles from "#web/room/locked-door.module.css";

export const LockedDoor = ({ enter }: { enter: (key: string) => void }) => {
  const { text, type, submit } = useLockedDoor(enter);
  return (
    <form className={styles.form} onSubmit={submit}>
      <input
        className={styles.input}
        value={text}
        onChange={({ target }) => type(target.value)}
        maxLength={KEY_LENGTH}
        aria-label="الرقم السري"
        inputMode="numeric"
        autoComplete="off"
        enterKeyHint="go"
      />
      <Button type="submit" tone="chili">
        ادخل
      </Button>
    </form>
  );
};
