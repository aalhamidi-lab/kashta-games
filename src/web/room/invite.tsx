import { QrCode } from "#web/room/qr-code.tsx";
import { copyLink, inviteTo, linkTo, shareLink } from "#web/room/share.ts";
import { useTable, useView } from "#web/table/use-table.ts";
import { Button } from "#web/ui/button.tsx";
import { IconButton } from "#web/ui/icon-button.tsx";
import { Icon } from "#web/ui/icon.tsx";

import styles from "#web/room/invite.module.css";

const lettersOf = (code: string) => Array.from(code, (letter, place) => ({ letter, key: `${place}${letter}` }));

export const Invite = () => {
  const { code } = useTable();
  const { settings } = useView();
  const invitation = inviteTo(code, settings.title);
  return (
    <section className={styles.invite}>
      <div className={styles.inside}>
        <div className={styles.words}>
          <h2 className={styles.label}>رمز اللعبة</h2>
          <p role="img" className={styles.code} aria-label={`رمز اللعبة ${code}`}>
            {lettersOf(code).map(({ letter, key }) => (
              <span key={key}>{letter}</span>
            ))}
          </p>
          <div className={styles.actions}>
            <Button tone="chili" onClick={() => void shareLink(invitation)}>
              <Icon name="share" />
              أرسل الرابط للربع
            </Button>
            <IconButton icon="copy" label="انسخ الرابط" tone="mist" onClick={() => void copyLink(invitation)} />
          </div>
        </div>
        <figure className={styles.scan}>
          <QrCode text={linkTo(code)} label="باركود رابط اللعبة" className={styles.qr} />
          <figcaption className={styles.hint}>صوّر الباركود وادخل على طول</figcaption>
        </figure>
      </div>
    </section>
  );
};
