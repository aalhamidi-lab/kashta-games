import type { MouseEvent, ReactNode } from "react";

import { IconButton } from "#web/ui/icon-button.tsx";
import { useModal } from "#web/ui/use-modal.ts";

import styles from "#web/ui/sheet.module.css";

interface SheetProps {
  title: string;
  // why: a stray tap beside a half-written form must not throw the writing away.
  isForm?: boolean;
  // why: what the sheet asks for stays in sight, however long the list above it is.
  foot?: ReactNode;
  onClose: () => void;
  children: ReactNode;
}

export const Sheet = ({ title, isForm = false, foot, onClose, children }: SheetProps) => {
  const ref = useModal();
  const closeFromOutside = ({ target, currentTarget }: MouseEvent) => {
    if (target === currentTarget && !isForm) onClose();
  };
  return (
    <dialog ref={ref} className={styles.sheet} aria-label={title} onCancel={onClose} onClick={closeFromOutside}>
      <div className={styles.head}>
        <h2>{title}</h2>
        <IconButton icon="close" label="إغلاق" tone="mist" onClick={onClose} />
      </div>
      <div className={styles.body}>{children}</div>
      {foot !== undefined && <div className={styles.foot}>{foot}</div>}
    </dialog>
  );
};
