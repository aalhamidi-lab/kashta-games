import type { ReactNode } from "react";

import { Icon, type IconName } from "#web/ui/icon.tsx";

import styles from "#web/ui/link-strip.module.css";

interface LinkStripProps {
  href: string;
  icon: IconName;
  title: string;
  text: string;
  children?: ReactNode;
}

export const LinkStrip = ({ href, icon, title, text, children }: LinkStripProps) => (
  <a href={href} className={styles.strip}>
    <Icon name={icon} />
    <strong>{title}</strong>
    <span>{text}</span>
    {children}
  </a>
);
