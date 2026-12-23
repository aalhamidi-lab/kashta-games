import type { ComponentProps } from "react";

import styles from "#web/ui/field.module.css";

interface TextAreaProps extends ComponentProps<"textarea"> {
  label: string;
  hint?: string | undefined;
}

export const TextArea = ({ label, hint, ...rest }: TextAreaProps) => (
  <label className={styles.field}>
    <span className={styles.label}>{label}</span>
    <textarea className={styles.input} autoComplete="off" {...rest} />
    {hint !== undefined && <span className={styles.hint}>{hint}</span>}
  </label>
);
