import { CODE_LENGTH } from "#protocol/messages.ts";
import { LINK_TEXT } from "#web/copy/messages.ts";
import { useCodeForm } from "#web/home/use-code-form.ts";
import type { Problem } from "#web/table/table.ts";
import { Art } from "#web/ui/art.tsx";
import { Credit } from "#web/ui/credit.tsx";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/tv/tv-door.module.css";
import tv from "#web/tv/tv.module.css";

const ASKING = { title: "شاشة العرض", text: "اكتب رمز اللعبة اللي في جوال المدير، وتطلع هنا كبيرة قدام الكل" };

// what: where a television asks for a code, because a remote is too slow to write a whole link with.
export const TvDoor = ({ problem }: { problem?: Problem }) => {
  const { code, setCode, submit, games } = useCodeForm("/tv");
  const { title, text } = problem === undefined ? ASKING : LINK_TEXT[problem];
  return (
    <main className={cx(tv.units, tv.sizes, styles.door)}>
      <Art name="logo" label="ملح اللمّة" className={styles.logo} />
      <h1 className={styles.title}>{title}</h1>
      <p className={styles.text}>{text}</p>
      <form className={styles.form} onSubmit={submit}>
        <input
          className={styles.code}
          value={code}
          onChange={({ target }) => setCode(target.value)}
          maxLength={CODE_LENGTH}
          aria-label="رمز اللعبة"
          placeholder="ABC23"
          autoComplete="off"
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="go"
        />
        <button type="submit" className={styles.go}>
          اعرض اللعبة
        </button>
      </form>
      {games.length > 0 && (
        <ul className={styles.recent} aria-label="آخر ألعابك">
          {games.map(game => (
            <li key={game.code}>
              <a href={`/tv?g=${game.code}`}>
                {game.title} <bdi>{game.code}</bdi>
              </a>
            </li>
          ))}
        </ul>
      )}
      <Credit className={tv.credit} />
    </main>
  );
};
