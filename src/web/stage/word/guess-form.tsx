import { MAX_SHORT } from "#content/schema.ts";
import type { WordView } from "#game/index.ts";
import { useGuess } from "#web/stage/word/use-guess.ts";
import { Button } from "#web/ui/button.tsx";

import styles from "#web/stage/word/word-stage.module.css";

export const GuessForm = ({ ask }: { ask: WordView }) => {
  const { text, setText, submit, isSending } = useGuess(ask);
  return (
    <form className={styles.form} onSubmit={submit}>
      <input
        className={styles.input}
        value={text}
        onChange={({ target }) => setText(target.value)}
        maxLength={MAX_SHORT}
        aria-label="اكتب الكلمة"
        placeholder="اكتب الكلمة"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="send"
      />
      <Button type="submit" tone="ink" size="big" disabled={isSending || text.trim() === ""}>
        أرسل
      </Button>
    </form>
  );
};
