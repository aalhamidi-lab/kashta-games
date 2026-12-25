import { useState } from "react";

import { MainStep } from "#web/host/main-step.tsx";
import { ManageSheet } from "#web/host/manage-sheet.tsx";
import { SegmentSheet } from "#web/host/segment-sheet.tsx";
import { StopButton } from "#web/host/stop-button.tsx";
import { useSteps } from "#web/host/use-steps.ts";
import { Button } from "#web/ui/button.tsx";
import { Icon } from "#web/ui/icon.tsx";

import styles from "#web/host/dock.module.css";

// what: the host's controls. The one big button is always the next thing to do.
export const Dock = () => {
  const [open, setOpen] = useState<"segments" | "manage" | null>(null);
  const { main, others, stop } = useSteps();
  const close = () => setOpen(null);
  const pick = () => setOpen("segments");
  return (
    <nav className={styles.dock} aria-label="أدوات المدير">
      {others.length > 0 && (
        <div className={styles.others}>
          {others.map(({ label, meaning, run }) => (
            <Button key={meaning} size="small" className={styles.other} onClick={run}>
              {label}
            </Button>
          ))}
        </div>
      )}
      <div className={styles.row}>
        {stop ? (
          <StopButton key={stop.label} onStop={stop.run} />
        ) : (
          <button type="button" className={styles.side} onClick={pick}>
            <Icon name="segments" />
            الفقرات
          </button>
        )}
        <MainStep
          className={styles.main}
          isOff={main?.isOff ?? false}
          isAsked={main?.isAsked ?? false}
          meaning={main?.meaning ?? "pick"}
          onPress={main?.run ?? pick}
        >
          {main?.label ?? "اختر فقرة"}
        </MainStep>
        <button type="button" className={styles.side} onClick={() => setOpen("manage")}>
          <Icon name="settings" />
          الإدارة
        </button>
      </div>
      {open === "segments" && <SegmentSheet onClose={close} />}
      {open === "manage" && <ManageSheet onClose={close} />}
    </nav>
  );
};
