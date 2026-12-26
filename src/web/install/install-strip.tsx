import { InstallSheet } from "#web/install/install-sheet.tsx";
import { isInstalled } from "#web/install/offer.ts";
import { useInstall } from "#web/install/use-install.ts";
import { Icon } from "#web/ui/icon.tsx";

import styles from "#web/ui/link-strip.module.css";

export const InstallStrip = () => {
  const { isExplaining, install, close } = useInstall();
  if (isInstalled()) return null;
  return (
    <>
      <button type="button" className={styles.strip} onClick={() => void install()}>
        <Icon name="install" />
        <strong>ضيفها لجوالك</strong>
        <span>تصير تطبيق بين تطبيقاتك، بدون متجر</span>
      </button>
      {isExplaining && <InstallSheet onClose={close} />}
    </>
  );
};
