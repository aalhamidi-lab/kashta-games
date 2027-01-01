import { QrCode } from "#web/room/qr-code.tsx";
import { linkTo, siteName } from "#web/room/share.ts";
import { useTableState, useView } from "#web/table/use-table.ts";
import { TvStanding } from "#web/tv/tv-standing.tsx";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/tv/tv-side.module.css";

interface TvSideProps {
  isWide: boolean;
  // what: beside the list of segments, once someone is in.
  isSlim: boolean;
}

const callFor = (isWide: boolean, isSlim: boolean, key: string | null) => {
  if (!isWide && key !== null) return `الرقم السري ${key}`;
  return isWide && !isSlim ? "صوّر الباركود وادخل" : "ادخل معنا";
};

// what: the label of the pack, with the way in where a pack has its barcode. Before the game it is all way in.
export const TvSide = ({ isWide, isSlim }: TvSideProps) => {
  const { code, key } = useTableState();
  const { isOnePhone } = useView();
  return (
    <aside
      className={cx(styles.label, isWide && styles.wide, isSlim && styles.slim)}
      aria-label={isWide ? "كيف تدخل" : "اللاعبين والنقاط"}
    >
      {!isWide && <TvStanding />}
      {!isOnePhone && (
        <div className={styles.join}>
          <p className={styles.call}>{callFor(isWide, isSlim, key)}</p>
          <QrCode text={linkTo({ code, key })} label="باركود رابط اللمّة" className={styles.qr} />
          {isWide && (
            <p className={styles.or}>
              أو افتح <bdi>{siteName()}</bdi> واكتب الرمز
              {key !== null && (
                <>
                  {" "}
                  والرقم السري <bdi>{key}</bdi>
                </>
              )}
            </p>
          )}
          <p className={styles.code} style={{ "--letters": code.length }} aria-label={`رمز اللمّة ${code}`}>
            {code}
          </p>
        </div>
      )}
    </aside>
  );
};
