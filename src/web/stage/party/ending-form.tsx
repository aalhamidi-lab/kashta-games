import { MAX_ENDING } from "#content/schema.ts";
import type { FunnyView } from "#game/index.ts";
import { useEnding } from "#web/stage/party/use-ending.ts";
import { Button } from "#web/ui/button.tsx";

import styles from "#web/stage/party/bluff.module.css";

export const EndingForm = ({ funny, person }: { funny: FunnyView; person: string }) => {
  const { text, setText, submit, isSending } = useEnding(funny, person);
  return (
    <form className={styles.form} onSubmit={submit}>
      <input
        className={styles.input}
        value={text}
        onChange={({ target }) => setText(target.value)}
        maxLength={MAX_ENDING}
        aria-label="تكملتك"
        placeholder="كمّلها بشي يضحّك"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="send"
      />
      <Button type="submit" tone="ink" size="big" isWide disabled={isSending || text.trim() === ""}>
        أرسل
      </Button>
      <p className={styles.note} role="status">
        {text.length >= MAX_ENDING ? "خلصت المساحة، خلّها أقصر" : ""}
      </p>
    </form>
  );
};
