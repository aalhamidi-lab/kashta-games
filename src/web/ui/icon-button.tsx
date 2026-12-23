import type { ComponentProps } from "react";

import { Button } from "#web/ui/button.tsx";
import { Icon, type IconName } from "#web/ui/icon.tsx";

import styles from "#web/ui/button.module.css";

interface IconButtonProps extends Omit<ComponentProps<typeof Button>, "children" | "aria-label"> {
  icon: IconName;
  label: string;
}

export const IconButton = ({ icon, label, ...rest }: IconButtonProps) => (
  <Button size="small" className={styles.square} aria-label={label} title={label} {...rest}>
    <Icon name={icon} />
  </Button>
);
