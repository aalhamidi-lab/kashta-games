import { KEY_LENGTH } from "#protocol/codes.ts";
import { LINK_TEXT } from "#web/copy/messages.ts";
import { useLockedDoor } from "#web/room/use-locked-door.ts";
import type { Problem } from "#web/table/table.ts";
import { Art } from "#web/ui/art.tsx";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/tv/tv-door.module.css";
import tv from "#web/tv/tv.module.css";

interface TvKeyProps {
  link: Problem;
  enter: (key: string) => void;
}

export const TvKey = ({ link, enter }: TvKeyProps) => {
  const { text, type, submit } = useLockedDoor(enter);
  return (
    <main className={cx(tv.units, tv.sizes, styles.door)}>
      <Art name="logo" label="ملح اللمّة" className={styles.logo} />
      <h1 className={styles.title}>{LINK_TEXT[link].title}</h1>
      <p className={styles.text}>{LINK_TEXT[link].text}</p>
      <form className={styles.form} onSubmit={submit}>
        <input
          className={styles.code}
          value={text}
          onChange={({ target }) => type(target.value)}
          maxLength={KEY_LENGTH}
          aria-label="الرقم السري"
          inputMode="numeric"
          autoComplete="off"
          enterKeyHint="go"
        />
        <button type="submit" className={styles.go}>
          اعرض اللمّة
        </button>
      </form>
    </main>
  );
};
