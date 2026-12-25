import { useState, type SyntheticEvent } from "react";

import { Art } from "#web/ui/art.tsx";
import { Button } from "#web/ui/button.tsx";
import { Credit } from "#web/ui/credit.tsx";
import { Field } from "#web/ui/field.tsx";

import styles from "#web/owner/pin-form.module.css";

export const PinForm = ({ onEnter }: { onEnter: (pin: string) => Promise<void> }) => {
  const [pin, setPin] = useState("");
  const [isSending, setIsSending] = useState(false);
  const enter = async () => {
    setIsSending(true);
    await onEnter(pin);
    setIsSending(false);
  };
  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    void enter();
  };
  return (
    <main className={styles.page}>
      <Art name="mascot-hello" className={styles.mascot} />
      <h1 className={styles.title}>إدارة الموقع</h1>
      <form className={styles.form} onSubmit={submit}>
        <Field
          label="الرمز السري"
          type="password"
          value={pin}
          required
          autoComplete="current-password"
          enterKeyHint="go"
          onChange={({ target }) => setPin(target.value)}
        />
        <Button type="submit" tone="chili" size="big" isWide disabled={isSending || pin.trim() === ""}>
          ادخل
        </Button>
      </form>
      <Credit />
    </main>
  );
};
