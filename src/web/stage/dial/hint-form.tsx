import { MAX_HINT } from "#content/schema.ts";
import type { DialView } from "#game/index.ts";
import { DialBoard } from "#web/stage/dial/dial-board.tsx";
import { Gauge } from "#web/stage/dial/gauge.tsx";
import { useDial } from "#web/stage/dial/use-dial.ts";
import { useHint } from "#web/stage/dial/use-hint.ts";
import { Button } from "#web/ui/button.tsx";

import styles from "#web/stage/party/bluff.module.css";

// what: for the eyes of one person: where the star is, and the place for the word that leads to it.
export const HintForm = ({ dial }: { dial: DialView }) => {
  const { text, setText, submit, isSending } = useHint(dial);
  const { change } = useDial(dial);
  return (
    <DialBoard>
      <p className={styles.note}>النجمة لك وحدك. اكتب كلمة تدلّ ربعك على مكانها</p>
      <Gauge from={dial.from} to={dial.to} target={dial.target} />
      <form className={styles.form} onSubmit={submit}>
        <input
          className={styles.input}
          value={text}
          onChange={({ target }) => setText(target.value)}
          maxLength={MAX_HINT}
          aria-label="كلمتك"
          placeholder="كلمة وحدة"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="send"
        />
        <Button type="submit" tone="ink" size="big" isWide disabled={isSending || text.trim() === ""}>
          أرسل
        </Button>
      </form>
      {dial.mayChange && (
        <Button size="small" onClick={change}>
          غيّر الشريط
        </Button>
      )}
    </DialBoard>
  );
};
