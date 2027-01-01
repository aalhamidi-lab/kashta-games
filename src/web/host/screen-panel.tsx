import { copyLink, screenOf, shareLink, siteName } from "#web/room/share.ts";
import { goTo } from "#web/route.ts";
import { useTableState, useView } from "#web/table/use-table.ts";
import { Button } from "#web/ui/button.tsx";
import { IconButton } from "#web/ui/icon-button.tsx";
import { Icon } from "#web/ui/icon.tsx";

import styles from "#web/host/screen-panel.module.css";

// what: how the host brings the game up on a television. Most will mirror an iPhone, so its steps come first.
export const ScreenPanel = () => {
  const { code, key } = useTableState();
  const { settings, isOnePhone } = useView();
  const screen = screenOf({ code, key }, settings.title);
  return (
    <>
      <p className={styles.lead}>
        {`الأسئلة والوقت والنقاط تطلع كبيرة على التلفزيون، ${isOnePhone ? "وتلعبون من جوالك" : "والكل يلعب من جواله"}.`}
      </p>
      <ol className={styles.steps}>
        <li>
          أرسل الرابط لجوال ثاني أو آيباد، وافتحه منه
          <div className={styles.actions}>
            <Button tone="chili" onClick={() => void shareLink(screen)}>
              <Icon name="share" />
              أرسل رابط الشاشة
            </Button>
            <IconButton icon="copy" label="انسخ رابط الشاشة" tone="mist" onClick={() => void copyLink(screen)} />
          </div>
        </li>
        <li>اقلب الجوال بالعرض</li>
        <li>افتح مركز التحكم، واضغط «انعكاس الشاشة»، واختر التلفزيون</li>
      </ol>
      <Button tone="ink" onClick={() => goTo(`/tv?g=${code}`)}>
        <Icon name="tv" />
        اعرضها من هذا الجوال
      </Button>
      <p className={styles.note}>لو عرضتها من جوالك، المس الشاشة وتطلع لك أزرار اللعبة.</p>
      <p className={styles.note}>
        التلفزيون أو الكمبيوتر فيه متصفح؟ افتح فيه <bdi>{siteName()}/tv</bdi> واكتب الرمز <bdi>{code}</bdi>
        {key !== null && (
          <>
            {" "}
            والرقم السري <bdi>{key}</bdi>
          </>
        )}
      </p>
    </>
  );
};
