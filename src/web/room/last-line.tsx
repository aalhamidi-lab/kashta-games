import { hasEnded } from "#web/table/has-ended.ts";
import { useView } from "#web/table/use-table.ts";
import { Credit } from "#web/ui/credit.tsx";

import styles from "#web/room/game-screen.module.css";

// why: every pixel of a question is taken, and one more line would push what is pressed under the host's bar.
export const LastLine = ({ isJoining }: { isJoining: boolean }) => {
  const { stage } = useView();
  const isPlaying = stage !== null && !hasEnded(stage);
  return isPlaying && !isJoining ? null : <Credit className={styles.credit} />;
};
