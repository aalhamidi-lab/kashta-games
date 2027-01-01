import type { ReactNode } from "react";

import { Art } from "#web/ui/art.tsx";
import { Button } from "#web/ui/button.tsx";
import { Credit } from "#web/ui/credit.tsx";

import styles from "#web/ui/message.module.css";

interface MessageProps {
  title: string;
  text: string;
  canRetry?: boolean;
  children?: ReactNode;
}

export const Message = ({ title, text, canRetry = false, children }: MessageProps) => (
  <main className={styles.message}>
    <Art name="mascot-oops" className={styles.mascot} />
    <h1 className={styles.title}>{title}</h1>
    <p className={styles.text}>{text}</p>
    {children}
    {canRetry && (
      <Button tone="chili" onClick={() => window.location.reload()}>
        حدّث الصفحة
      </Button>
    )}
    <a href="/" className={styles.link}>
      الصفحة الرئيسية
    </a>
    <Credit />
  </main>
);
