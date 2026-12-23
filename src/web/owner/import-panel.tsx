import { useImport } from "#web/owner/use-import.ts";
import type { Change } from "#web/owner/use-owner.ts";
import { Button } from "#web/ui/button.tsx";
import { Field } from "#web/ui/field.tsx";

import styles from "#web/owner/owner.module.css";

export const ImportPanel = ({ change }: { change: Change }) => {
  const { pin, setPin, isMoving, report, submit } = useImport(change);
  return (
    <form className={styles.panel} onSubmit={submit}>
      <h2>نقل المحتوى من الموقع القديم</h2>
      <p>
        ينقل اللي ضفته أو عدّلته أو حذفته هناك، ومعه الصور والإعدادات. الموقع القديم ما يتغيّر فيه شي. وإذا نقلت مرة ثانية،
        يرجع المنقول مثل ما هو في الموقع القديم.
      </p>
      <Field
        label="رمز الموقع القديم (إذا غير رمزك هنا)"
        type="password"
        value={pin}
        onChange={({ target }) => setPin(target.value)}
      />
      <Button type="submit" tone="ink" isWide disabled={isMoving}>
        {isMoving ? "ننقل…" : "انقل المحتوى"}
      </Button>
      {report !== "" && <p role="status">{report}</p>}
    </form>
  );
};
