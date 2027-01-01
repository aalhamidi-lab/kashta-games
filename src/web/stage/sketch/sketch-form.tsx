import { MAX_TOPIC } from "#content/schema.ts";
import type { SketchView } from "#game/index.ts";
import { useSketchGuess } from "#web/stage/sketch/use-sketch-guess.ts";
import { Button } from "#web/ui/button.tsx";

import styles from "#web/stage/sketch/sketch.module.css";

export const SketchForm = ({ sketch, person }: { sketch: SketchView; person: string }) => {
  const { text, setText, submit, isSending } = useSketchGuess(sketch, person);
  return (
    <form className={styles.form} onSubmit={submit}>
      <input
        className={styles.input}
        value={text}
        onChange={({ target }) => setText(target.value)}
        maxLength={MAX_TOPIC}
        aria-label="وش الرسمة؟"
        placeholder="وش الرسمة؟"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="send"
      />
      <Button type="submit" tone="ink" disabled={isSending || text.trim() === ""}>
        أرسل
      </Button>
    </form>
  );
};
