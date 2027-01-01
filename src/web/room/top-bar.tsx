import { useState } from "react";

import { InviteSheet } from "#web/room/invite-sheet.tsx";
import { MeSheet } from "#web/room/me-sheet.tsx";
import { ScoreSheet } from "#web/room/score-sheet.tsx";
import { SoundButton } from "#web/room/sound-button.tsx";
import { WatchersBadge } from "#web/room/watchers-badge.tsx";
import { useMe, useTableState, useView } from "#web/table/use-table.ts";
import { Art } from "#web/ui/art.tsx";
import { cx } from "#web/ui/cx.ts";
import { Face } from "#web/ui/face.tsx";
import { Icon } from "#web/ui/icon.tsx";

import styles from "#web/room/top-bar.module.css";

// what: longer codes than this are drawn smaller.
const SHORT = 5;

interface TopBarProps {
  isJoining: boolean;
  onJoin: () => void;
}

export const TopBar = ({ isJoining, onJoin }: TopBarProps) => {
  const { isOnePhone } = useView();
  const { code } = useTableState();
  const me = useMe();
  const [open, setOpen] = useState<"invite" | "scores" | "me" | null>(null);
  const close = () => setOpen(null);
  return (
    <header className={styles.bar}>
      <a href="/" className={styles.home} aria-label="الصفحة الرئيسية">
        <Art name="logo-line" className={styles.logo} />
      </a>
      <SoundButton className={styles.round} />
      {!isJoining && (
        <button
          type="button"
          className={cx(styles.round, styles.points)}
          aria-label="النقاط"
          onClick={() => setOpen("scores")}
        >
          <Icon name="trophy" />
          <WatchersBadge />
        </button>
      )}
      {!isOnePhone && (
        <button
          type="button"
          className={cx(styles.round, code.length > SHORT && styles.long)}
          aria-label={`رمز اللعبة ${code}`}
          onClick={() => setOpen("invite")}
        >
          {code}
        </button>
      )}
      {me !== null && (
        <button type="button" className={cx(styles.round, styles.me)} aria-label="أنت" onClick={() => setOpen("me")}>
          <Face face={me.face} size={40} />
          <span className={styles.pen}>
            <Icon name="edit" />
          </span>
        </button>
      )}
      {me === null && !isOnePhone && !isJoining && (
        <button type="button" className={styles.round} onClick={onJoin}>
          العب
        </button>
      )}
      {open === "invite" && <InviteSheet onClose={close} />}
      {open === "scores" && <ScoreSheet onClose={close} />}
      {open === "me" && me !== null && <MeSheet me={me} onClose={close} />}
    </header>
  );
};
