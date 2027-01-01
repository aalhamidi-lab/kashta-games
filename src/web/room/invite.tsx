import type { ReactNode } from "react";

import { QrCode } from "#web/room/qr-code.tsx";
import { copyLink, inviteTo, linkTo, shareLink } from "#web/room/share.ts";
import { WatchersLine } from "#web/room/watchers-line.tsx";
import { useTableState, useView } from "#web/table/use-table.ts";
import { Button } from "#web/ui/button.tsx";
import { IconButton } from "#web/ui/icon-button.tsx";
import { Icon } from "#web/ui/icon.tsx";

import styles from "#web/room/invite.module.css";

const lettersOf = (code: string) => Array.from(code, (letter, place) => ({ letter, id: `${place}${letter}` }));

// what: the ways into the game. The host may have more of them to offer, and they come before the code to scan.
interface InviteProps {
  // what: something to do with the code, beside its name.
  besideCode?: ReactNode;
  children?: ReactNode;
}

export const Invite = ({ besideCode, children }: InviteProps) => {
  const { code, key } = useTableState();
  const { settings } = useView();
  const invitation = inviteTo({ code, key }, settings.title);
  return (
    <section className={styles.invite}>
      <div className={styles.inside}>
        <div className={styles.words}>
          <div className={styles.head}>
            <h2 className={styles.label}>رمز اللمّة</h2>
            {besideCode}
          </div>
          <p role="img" className={styles.code} style={{ "--letters": code.length }} aria-label={`رمز اللمّة ${code}`}>
            {lettersOf(code).map(({ letter, id }) => (
              <span key={id}>{letter}</span>
            ))}
          </p>
          {key !== null && (
            <p className={styles.key}>
              الرقم السري <bdi>{key}</bdi>
            </p>
          )}
          <div className={styles.actions}>
            <Button tone="chili" onClick={() => void shareLink(invitation)}>
              <Icon name="share" />
              أرسل الرابط للربع
            </Button>
            <IconButton icon="copy" label="انسخ الرابط" tone="mist" onClick={() => void copyLink(invitation)} />
          </div>
          {children}
          <WatchersLine />
        </div>
        <figure className={styles.scan}>
          <QrCode text={linkTo({ code, key })} label="باركود رابط اللمّة" className={styles.qr} />
          <figcaption className={styles.hint}>صوّر الباركود وادخل على طول</figcaption>
        </figure>
      </div>
    </section>
  );
};
