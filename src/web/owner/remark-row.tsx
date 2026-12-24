import type { ReviewSummary } from "#protocol/review.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { dayName } from "#web/copy/day-name.ts";
import { ConfirmButton } from "#web/ui/confirm-button.tsx";

import styles from "#web/owner/reviews-panel.module.css";

interface RemarkRowProps {
  remark: ReviewSummary["remarks"][number];
  onRemove: () => void;
}

export const RemarkRow = ({ remark: { day, score, isHost, text }, onRemove }: RemarkRowProps) => (
  <li className={styles.remark}>
    <p className={styles.text}>{text}</p>
    <p className={styles.from}>
      {isHost ? "مدير لعبة" : "لاعب"} عطاها {arabicNumber(score)} من ١٠، {dayName(day)}
    </p>
    <ConfirmButton size="small" question="أكيد؟" onConfirm={onRemove}>
      احذف
    </ConfirmButton>
  </li>
);
