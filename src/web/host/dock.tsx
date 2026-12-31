import { useState } from "react";

import { CutSheet } from "#web/host/cut-sheet.tsx";
import { MainStep } from "#web/host/main-step.tsx";
import { ManageSheet } from "#web/host/manage-sheet.tsx";
import { SegmentSheet } from "#web/host/segment-sheet.tsx";
import { StopButton } from "#web/host/stop-button.tsx";
import { useLeave } from "#web/host/use-leave.ts";
import { useSteps } from "#web/host/use-steps.ts";
import { Button } from "#web/ui/button.tsx";
import { ConfirmButton } from "#web/ui/confirm-button.tsx";
import { Icon } from "#web/ui/icon.tsx";

import styles from "#web/host/dock.module.css";

// what: the host's controls. The one big button is always the next thing to do.
export const Dock = () => {
  const [open, setOpen] = useState<"segments" | "manage" | null>(null);
  const { leaving, leave, isCut, stay } = useLeave();
  const { main, others, stop } = useSteps(leave);
  const close = () => setOpen(null);
  const pick = () => setOpen("segments");
  return (
    <nav className={styles.dock} aria-label="أدوات المدير" data-tall={others.length > 0 || undefined}>
      {others.length > 0 && (
        <div className={styles.others}>
          {others.map(({ label, meaning, isAsked, isOff, question, target, run }) =>
            isAsked ? (
              <ConfirmButton
                key={target}
                size="small"
                tone="glass"
                className={styles.asked}
                question={question}
                onConfirm={run}
              >
                {label}
              </ConfirmButton>
            ) : (
              <Button key={meaning} size="small" tone="glass" className={styles.other} disabled={isOff} onClick={run}>
                {label}
              </Button>
            )
          )}
        </div>
      )}
      <div className={styles.row}>
        {stop ? (
          <StopButton key={stop.target} isAsked={!isCut(stop.command)} onStop={stop.run} />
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
          target={main?.target ?? "pick"}
          onPress={main?.run ?? pick}
        >
          {main?.label ?? "اختر فقرة"}
        </MainStep>
        <button type="button" className={styles.side} onClick={() => setOpen("manage")}>
          <Icon name="settings" />
          الإدارة
        </button>
      </div>
      {leaving !== null && <CutSheet command={leaving} onStay={stay} onGone={stay} />}
      {open === "segments" && <SegmentSheet onClose={close} />}
      {open === "manage" && <ManageSheet onClose={close} />}
    </nav>
  );
};
