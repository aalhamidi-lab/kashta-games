import { useState } from "react";

import { ManageSheet } from "#web/host/manage-sheet.tsx";
import { Button } from "#web/ui/button.tsx";
import { Icon } from "#web/ui/icon.tsx";

import styles from "#web/host/host-ways.module.css";

// why: a new host cannot know that someone without a phone may play, or that the game goes up on a television.
export const HostWays = () => {
  const [open, setOpen] = useState<"people" | "screen" | null>(null);
  return (
    <div className={styles.ways}>
      <Button tone="mist" size="small" className={styles.way} onClick={() => setOpen("people")}>
        <Icon name="plus" />
        لاعب بدون جوال
      </Button>
      <Button tone="mist" size="small" className={styles.way} onClick={() => setOpen("screen")}>
        <Icon name="tv" />
        على التلفزيون
      </Button>
      {open !== null && <ManageSheet first={open} onClose={() => setOpen(null)} />}
    </div>
  );
};
