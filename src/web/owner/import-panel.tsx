import { useImport } from "#web/owner/use-import.ts";
import type { Change } from "#web/owner/use-owner.ts";
import { ConfirmButton } from "#web/ui/confirm-button.tsx";

import styles from "#web/owner/owner.module.css";

export const ImportPanel = ({ change }: { change: Change }) => {
  const { isMoving, report, start } = useImport(change);
  return (
    <section className={styles.panel}>
      <h2>نقل المحتوى من الموقع القديم</h2>
      <p>
        ينقل اللي ضفته أو عدّلته أو حذفته هناك، ومعه الصور والإعدادات. الموقع القديم ما يتغيّر فيه شي. وإذا نقلت مرة ثانية،
        يرجع المنقول مثل ما هو في الموقع القديم.
      </p>
      <ConfirmButton question="أكيد؟ اضغط مرة ثانية وننقل" tone="ink" isWide disabled={isMoving} onConfirm={start}>
        {isMoving ? "ننقل…" : "انقل المحتوى"}
      </ConfirmButton>
      {report !== "" && <p role="status">{report}</p>}
    </section>
  );
};
