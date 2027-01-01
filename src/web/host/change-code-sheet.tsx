import { LONGEST_CODE } from "#protocol/codes.ts";
import { CODE_RULE } from "#web/copy/codes.ts";
import { useChangeCode } from "#web/host/use-change-code.ts";
import { Button } from "#web/ui/button.tsx";
import { Sheet } from "#web/ui/sheet.tsx";

import styles from "#web/host/change-code.module.css";

export const ChangeCodeSheet = ({ onClose }: { onClose: () => void }) => {
  const { text, type, answer, submit, ask, isSending } = useChangeCode(onClose);
  return (
    <Sheet title="غيّر الرمز" isForm onClose={onClose}>
      <form className={styles.form} onSubmit={submit}>
        <input
          className={styles.input}
          value={text}
          onChange={({ target }) => type(target.value)}
          maxLength={LONGEST_CODE}
          aria-label="الرمز الجديد"
          placeholder="AHLY1"
          autoComplete="off"
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="done"
        />
        <div className={styles.answer} role="status">
          {answer === null && <p>{CODE_RULE}</p>}
          {answer?.kind === "problem" && <p className={styles.problem}>{answer.text}</p>}
          {answer?.kind === "taken" && (
            <>
              <p className={styles.problem}>
                <bdi>{answer.code}</bdi> مستخدم الحين في لمّة ثانية
              </p>
              <Button tone="sun" size="small" disabled={isSending} onClick={() => void ask(answer.other, false)}>
                خلّه <bdi>{answer.other}</bdi>
              </Button>
            </>
          )}
          {answer?.kind === "yours" && (
            <>
              <p className={styles.problem}>الرمز عند لمّتك القديمة. تقفلها وتاخذ الرمز؟</p>
              <Button tone="sun" size="small" disabled={isSending} onClick={() => void ask(text, true)}>
                إيه، اقفل القديمة
              </Button>
            </>
          )}
        </div>
        <Button type="submit" tone="chili" isWide disabled={isSending || text.trim() === ""}>
          احفظ الرمز
        </Button>
        <p className={styles.note}>الرمز السهل ممكن يدخل فيه غيركم. واللي عنده الرابط الأول يدخل عادي.</p>
      </form>
    </Sheet>
  );
};
