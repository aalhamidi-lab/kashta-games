import { OfflineNote } from "#web/offline/offline-note.tsx";

import styles from "#web/room/lobby.module.css";

export const SoloNotes = () => (
  <div className={styles.solo}>
    <OfflineNote />
    <p className={styles.aside}>تبونها على التلفزيون؟ ابدأ لمّة جديدة واختر «من جوال واحد».</p>
  </div>
);
