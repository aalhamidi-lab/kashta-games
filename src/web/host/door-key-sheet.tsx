import { KEY_LENGTH } from "#protocol/codes.ts";
import { useDoorKey } from "#web/host/use-door-key.ts";
import { Button } from "#web/ui/button.tsx";
import { Sheet } from "#web/ui/sheet.tsx";

import styles from "#web/host/change-code.module.css";

export const DoorKeySheet = ({ onClose }: { onClose: () => void }) => {
  const { current, text, type, problem, submit, takeOff, isSending } = useDoorKey(onClose);
  return (
    <Sheet title="رقم سري للدخول" isForm onClose={onClose}>
      <form className={styles.form} onSubmit={submit}>
        <p className={styles.lead}>اللي يكتب رمز اللعبة ما يشوف شي لين يكتب الرقم. والرابط والباركود يدخّلون على طول.</p>
        <input
          className={styles.input}
          value={text}
          onChange={({ target }) => type(target.value)}
          maxLength={KEY_LENGTH}
          aria-label="الرقم السري"
          inputMode="numeric"
          autoComplete="off"
          enterKeyHint="done"
        />
        <p className={styles.problem} role="status">
          {problem}
        </p>
        <Button type="submit" tone="chili" isWide disabled={isSending || text === current}>
          {current === null ? "شغّل الرقم" : "غيّر الرقم"}
        </Button>
        {current !== null && (
          <Button tone="mist" isWide disabled={isSending} onClick={takeOff}>
            شيل الرقم
          </Button>
        )}
        <p className={styles.note}>
          اللي داخل باسمه يبقى مكانه. والمتفرجين والشاشة المفتوحة قبل، يُطلب منهم الرقم مرة وحدة.
        </p>
      </form>
    </Sheet>
  );
};
