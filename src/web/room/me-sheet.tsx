import { useState } from "react";

import type { PersonView } from "#game/index.ts";
import { FACE_NAMES } from "#game/index.ts";
import { NameForm } from "#web/room/name-form.tsx";
import { playCue } from "#web/sound/cues.ts";
import { useAct, useView } from "#web/table/use-table.ts";
import { Button } from "#web/ui/button.tsx";
import { ConfirmButton } from "#web/ui/confirm-button.tsx";
import { Face } from "#web/ui/face.tsx";
import { Icon } from "#web/ui/icon.tsx";
import { Sheet } from "#web/ui/sheet.tsx";

import styles from "#web/room/me-sheet.module.css";

interface MeSheetProps {
  me: PersonView;
  onClose: () => void;
}

export const MeSheet = ({ me, onClose }: MeSheetProps) => {
  const act = useAct();
  const { people } = useView();
  const [isNaming, setIsNaming] = useState(false);
  const taken = new Set(people.filter(({ id, isGone }) => id !== me.id && !isGone).map(({ face }) => face));
  const choose = (face: number) => {
    playCue("pop");
    void act({ type: "face", face });
  };
  const leave = () => {
    onClose();
    void act({ type: "leave" });
  };
  if (isNaming) {
    return (
      <Sheet title="عدّل اسمك" isForm onClose={onClose}>
        <NameForm person={me} onDone={() => setIsNaming(false)} />
      </Sheet>
    );
  }
  return (
    <Sheet title={me.name} onClose={onClose}>
      <div className={styles.top}>
        <p>اختر شخصيتك</p>
        <Button tone="sun" size="small" onClick={() => setIsNaming(true)}>
          <Icon name="edit" />
          عدّل اسمك
        </Button>
      </div>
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
