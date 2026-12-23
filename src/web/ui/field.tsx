import type { ComponentProps } from "react";

import styles from "#web/ui/field.module.css";

interface FieldProps extends ComponentProps<"input"> {
  label: string;
}

export const Field = ({ label, ...rest }: FieldProps) => (
  <label className={styles.field}>
    <span className={styles.label}>{label}</span>
    <input className={styles.input} autoComplete="off" {...rest} />
  </label>
);
