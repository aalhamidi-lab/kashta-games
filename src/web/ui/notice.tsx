import { useNotice } from "#web/ui/notices.ts";
import { usePopover } from "#web/ui/use-popover.ts";

import styles from "#web/ui/notice.module.css";

export const NoticeBox = () => {
  const notice = useNotice();
  const ref = usePopover(notice?.id);
  return (
    <div ref={ref} role="status" popover="manual" className={styles.box}>
      {notice && (
        <p key={notice.id} className={styles.text}>
          {notice.text}
        </p>
      )}
    </div>
  );
};
