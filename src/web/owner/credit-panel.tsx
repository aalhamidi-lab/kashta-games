import { useState, type SyntheticEvent } from "react";

import { MAX_CREDIT } from "#protocol/messages.ts";
import { saveCredit } from "#web/owner/owner-api.ts";
import type { Change } from "#web/owner/use-owner.ts";
import { Button } from "#web/ui/button.tsx";
import { Field } from "#web/ui/field.tsx";

import styles from "#web/owner/owner.module.css";

export const CreditPanel = ({ credit, change }: { credit: string; change: Change }) => {
  const [draft, setDraft] = useState(credit);
  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    void change(() => saveCredit(draft), "انحفظ");
  };
  return (
    <form className={styles.panel} onSubmit={submit}>
      <h2>آخر سطر في الصفحات</h2>
      <p>يطلع في نهاية كل صفحة، مثل «تطوير فلان». وإذا خلّيته فاضي ما يطلع شي.</p>
      <Field label="السطر" value={draft} maxLength={MAX_CREDIT} onChange={({ target }) => setDraft(target.value)} />
      <Button type="submit" tone="chili" size="big" isWide disabled={draft.trim() === credit}>
        احفظ السطر
      </Button>
    </form>
  );
};
