import { Art } from "#web/ui/art.tsx";

import styles from "#web/ui/loading.module.css";

export const Loading = ({ isSlow = false }: { isSlow?: boolean }) => (
  <main className={styles.loading} aria-busy="true">
    <Art name="mascot-hello" className={styles.mascot} />
    <p role="status" className={styles.text}>
      {isSlow ? "النت ضعيف، نحاول ندخّلك…" : "لحظة…"}
    </p>
  </main>
);
