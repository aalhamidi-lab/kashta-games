import { MAX_NAME } from "#game/index.ts";
import { REFUSAL_TEXT } from "#web/copy/messages.ts";
import { useJoin } from "#web/room/use-join.ts";
import { useView } from "#web/table/use-table.ts";
import { Art } from "#web/ui/art.tsx";
import { Button } from "#web/ui/button.tsx";

import styles from "#web/room/join.module.css";

export const Join = ({ onWatch }: { onWatch: () => void }) => {
  const { settings, isHost, people, isDismissed } = useView();
  // why: a code that is easy to guess may lead to other people, and their name says so before anyone goes in.
  const host = people.find(person => person.isHost);
  const { name, setName, submit, isSending, awayName, sayItIsMe, sayItIsNotMe } = useJoin();
  return (
    <section className={styles.join}>
      <div className={styles.hero}>
        <Art name="mascot-hello" className={styles.mascot} />
        <h1 className={styles.title}>{isHost ? "أنت المدير!" : settings.title}</h1>
        {!isHost && host !== undefined && <p className={styles.host}>{`سهرة ${host.name}`}</p>}
        <p className={styles.note}>{isHost ? "تبي تلعب معهم؟ اكتب اسمك" : "اكتب اسمك وادخل مع الربع"}</p>
      </div>
      {isDismissed && <p className={styles.same}>{REFUSAL_TEXT.dismissed}</p>}
      {awayName === null ? (
        <form className={styles.form} onSubmit={submit}>
          <input
            className={styles.input}
            value={name}
            onChange={({ target }) => setName(target.value)}
            maxLength={MAX_NAME}
            aria-label="اسمك"
            placeholder="اسمك"
            autoComplete="name"
            enterKeyHint="go"
          />
          <Button type="submit" tone="chili" size="big" isWide disabled={isSending || isDismissed}>
            ادخل اللعبة
          </Button>
          <Button tone="plain" onClick={onWatch}>
            {isHost ? "أدير بس، ما ألعب" : "أتفرج بس"}
          </Button>
        </form>
      ) : (
        <div className={styles.same}>
          <p>{`الاسم «${awayName}» مسجّل، والجوال مو متصل. هذا أنت؟`}</p>
          <Button tone="chili" onClick={sayItIsMe}>
            إيه، هذا أنا
          </Button>
          <Button tone="mist" onClick={sayItIsNotMe}>
            لا، بكتب اسم ثاني
          </Button>
        </div>
      )}
    </section>
  );
};
