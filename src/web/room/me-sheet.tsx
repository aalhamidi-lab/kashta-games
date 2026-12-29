import type { PersonView } from "#game/index.ts";
import { FACE_NAMES } from "#game/index.ts";
import { playCue } from "#web/sound/cues.ts";
import { useAct, useView } from "#web/table/use-table.ts";
import { ConfirmButton } from "#web/ui/confirm-button.tsx";
import { Face } from "#web/ui/face.tsx";
import { Sheet } from "#web/ui/sheet.tsx";

import styles from "#web/room/me-sheet.module.css";

interface MeSheetProps {
  me: PersonView;
  onClose: () => void;
}

export const MeSheet = ({ me, onClose }: MeSheetProps) => {
  const act = useAct();
  const { people } = useView();
  const taken = new Set(people.filter(({ id, isGone }) => id !== me.id && !isGone).map(({ face }) => face));
  const choose = (face: number) => {
    playCue("pop");
    void act({ type: "face", face });
  };
  const leave = () => {
    onClose();
    void act({ type: "leave" });
  };
  return (
    <Sheet title={me.name} onClose={onClose}>
      <p>اختر شخصيتك</p>
      <div className={styles.faces} role="group" aria-label="الشخصيات">
        {FACE_NAMES.map((name, face) => (
          <button
            key={name}
            type="button"
            className={styles.pick}
            aria-label={name}
            aria-pressed={face === me.face}
            disabled={taken.has(face)}
            onClick={() => choose(face)}
          >
            <Face face={face} />
          </button>
        ))}
      </div>
      <ConfirmButton question="أكيد؟ تطلع من اللعبة" onConfirm={leave}>
        اطلع من اللعبة
      </ConfirmButton>
    </Sheet>
  );
};
