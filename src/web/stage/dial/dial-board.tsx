import type { ReactNode } from "react";

import { cx } from "#web/ui/cx.ts";

import styles from "#web/stage/dial/dial-board.module.css";

interface DialBoardProps {
  children: ReactNode;
  isShown?: boolean;
}

// what: the strip and what belongs to it, which on a phone held sideways stands beside the strip.
export const DialBoard = ({ children, isShown = false }: DialBoardProps) => (
  <div className={cx(styles.board, isShown && styles.shown)}>{children}</div>
);
