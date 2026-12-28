import { useState } from "react";

import { ChangeCodeSheet } from "#web/host/change-code-sheet.tsx";
import { useView } from "#web/table/use-table.ts";
import { Icon } from "#web/ui/icon.tsx";

import styles from "#web/host/change-code.module.css";

// why: once a player is in, another code would only confuse whoever got the first one.
export const ChangeCode = () => {
  const { people } = useView();
  const [isOpen, setIsOpen] = useState(false);
  const isTooLate = people.some(({ hasPhone, isHost }) => hasPhone && !isHost);
  if (isTooLate && !isOpen) return null;
  return (
    <>
      <button type="button" className={styles.open} onClick={() => setIsOpen(true)}>
        <Icon name="edit" />
        غيّر الرمز
      </button>
      {isOpen && <ChangeCodeSheet onClose={() => setIsOpen(false)} />}
    </>
  );
};
