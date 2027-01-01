import { useState, type SyntheticEvent } from "react";

import { MAX_REMARK } from "#protocol/review.ts";
import { Button } from "#web/ui/button.tsx";
import { TextArea } from "#web/ui/text-area.tsx";

import styles from "#web/stage/closing/review-card.module.css";

interface RemarkFormProps {
  first: string;
  onSay: (remark: string) => void;
}

export const RemarkForm = ({ first, onSay }: RemarkFormProps) => {
  const [remark, setRemark] = useState(first);
  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    onSay(remark);
  };
  return (
    <form className={styles.form} onSubmit={submit}>
      <TextArea
        label="عندك ملاحظة لصاحب «ملح اللمّة»؟"
        rows={2}
        maxLength={MAX_REMARK}
        value={remark}
        onChange={event => setRemark(event.target.value)}
      />
      <div className={styles.actions}>
        <Button type="submit" tone="chili" disabled={remark.trim() === ""}>
          أرسل
        </Button>
        <Button tone="plain" onClick={() => onSay("")}>
          ما عندي
        </Button>
      </div>
    </form>
  );
};
