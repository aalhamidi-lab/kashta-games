import { useView } from "#web/table/use-table.ts";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/stage/search/hidden-board.module.css";
import board from "#web/stage/search/search-board.module.css";

// what: stands in the place of the letters while somebody else looks for the words with nobody helping them.
export const HiddenBoard = ({ player }: { player: string | null }) => {
  const person = useView().people.find(({ id }) => id === player);
  return person === undefined ? null : (
    <div className={board.board} style={{ "--size": 1 }}>
      <div className={styles.box}>
        <span className={styles.face}>
          <Face face={person.face} isLively />
        </span>
        <p className={styles.title}>{`${person.name} يدوّر الحين`}</p>
        <p className={styles.hint}>والحروف تطلع لكم إذا خلص الدور</p>
      </div>
    </div>
  );
};
