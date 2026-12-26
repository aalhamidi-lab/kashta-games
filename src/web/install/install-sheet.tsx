import { arabicNumber } from "#web/copy/arabic.ts";
import { deviceOf, INSTALL_NOTES, INSTALL_STEPS } from "#web/install/install-steps.ts";
import { Icon } from "#web/ui/icon.tsx";
import { Sheet } from "#web/ui/sheet.tsx";

import styles from "#web/install/install-sheet.module.css";

export const InstallSheet = ({ onClose }: { onClose: () => void }) => {
  const device = deviceOf(navigator);
  const note = INSTALL_NOTES[device];
  return (
    <Sheet title="ضيفها لجوالك" onClose={onClose}>
      <ol className={styles.steps}>
        {INSTALL_STEPS[device].map(({ text, icon }, place) => (
          <li key={text} className={styles.step}>
            <span className={styles.number} aria-hidden="true">
              {arabicNumber(place + 1)}
            </span>
            <p>{text}</p>
            {icon !== undefined && (
              <span className={styles.sign}>
                <Icon name={icon} />
              </span>
            )}
          </li>
        ))}
      </ol>
      {note !== "" && <p className={styles.note}>{note}</p>}
    </Sheet>
  );
};
