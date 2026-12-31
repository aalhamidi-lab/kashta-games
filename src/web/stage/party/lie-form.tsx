import { MAX_TOPIC } from "#content/schema.ts";
import type { BluffView } from "#game/index.ts";
import { useLie } from "#web/stage/party/use-lie.ts";
import { Button } from "#web/ui/button.tsx";

import styles from "#web/stage/party/bluff.module.css";

interface LieFormProps {
  bluff: BluffView;
  person: string;
}

export const LieForm = ({ bluff, person }: LieFormProps) => {
  const { text, setText, submit, isSending } = useLie(bluff, person);
  return (
    <form className={styles.form} onSubmit={submit}>
      <p className={styles.note}>ألّف جواب غلط يصدّقونه ربعك</p>
      <input
        className={styles.input}
        value={text}
        onChange={({ target }) => setText(target.value)}
        maxLength={MAX_TOPIC}
        aria-label="جوابك المخترع"
        placeholder="جوابك من راسك"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="send"
      />
      <Button type="submit" tone="ink" size="big" isWide disabled={isSending || text.trim() === ""}>
        أرسل
      </Button>
    </form>
  );
};
