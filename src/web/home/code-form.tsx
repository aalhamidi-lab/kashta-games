import { LONGEST_CODE } from "#protocol/codes.ts";
import { useCodeForm } from "#web/home/use-code-form.ts";
import { Button } from "#web/ui/button.tsx";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/home/home.module.css";

const SHORT = 5;

export const CodeForm = () => {
  const { code, setCode, submit, games } = useCodeForm("/");
  return (
    <section className={styles.join}>
      <h2 className={styles.joinTitle}>عندك رمز لمّة؟</h2>
      <form className={styles.joinRow} onSubmit={submit}>
        <input
          className={cx(styles.code, code.length > SHORT && styles.long)}
          value={code}
          onChange={({ target }) => setCode(target.value)}
          maxLength={LONGEST_CODE}
          aria-label="رمز اللمّة"
          placeholder="ABC23"
          autoComplete="off"
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="go"
        />
        <Button type="submit" tone="ink">
          ادخل
        </Button>
      </form>
      {games.length > 0 && (
        <>
          <h3>كنت تلعب في</h3>
          <ul className={styles.recent}>
            {games.map(game => (
              <li key={game.code}>
                <a href={`/?g=${game.code}`}>{`${game.title} · ${game.code}`}</a>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
};
