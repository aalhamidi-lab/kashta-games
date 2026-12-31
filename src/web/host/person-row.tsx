import { useState } from "react";

import type { PersonView } from "#game/index.ts";
import { arabicNumber, scoreText } from "#web/copy/arabic.ts";
import { NameForm } from "#web/room/name-form.tsx";
import { useAct, useTable } from "#web/table/use-table.ts";
import { Button } from "#web/ui/button.tsx";
import { ConfirmButton } from "#web/ui/confirm-button.tsx";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/host/people-panel.module.css";

const noteFor = ({ isHost, hasPhone, isHere }: PersonView, isSolo: boolean) => {
  if (isSolo) return "";
  if (!hasPhone) return "بدون جوال";
  const place = isHere ? "" : "جواله مو متصل";
  return isHost ? ["مدير", place].filter(Boolean).join(" · ") : place;
};

export const PersonRow = ({ person }: { person: PersonView }) => {
  const { isSolo } = useTable();
  const act = useAct();
  const { id, name, face, points, hasPhone, isHere, isHost } = person;
  const note = noteFor(person, isSolo);
  const [isNaming, setIsNaming] = useState(false);
  return (
    <li className={styles.person}>
      <Face face={face} size={46} isAway={hasPhone && !isHere} />
      <span className={styles.name}>
        {name}
        {note !== "" && <small>{note}</small>}
      </span>
      <span className={styles.points}>{scoreText(points)}</span>
      <span className={styles.actions}>
        <Button size="small" tone="sun" onClick={() => void act({ type: "award", person: id })}>
          {`+${arabicNumber(10)}`}
        </Button>
        <Button size="small" tone="mist" onClick={() => setIsNaming(!isNaming)}>
          عدّل الاسم
        </Button>
        {hasPhone && !isHost && (
          <ConfirmButton
            size="small"
            question="أكيد؟ يصير مدير معك"
            onConfirm={() => void act({ type: "promote", person: id })}
          >
            خلّه مدير معي
          </ConfirmButton>
        )}
        <ConfirmButton
          size="small"
          question={`أكيد؟ يطلع ${name}`}
          onConfirm={() => void act({ type: "unseat", person: id })}
        >
          طلّعه
        </ConfirmButton>
      </span>
      {isNaming && (
        <div className={styles.naming}>
          <NameForm person={person} onDone={() => setIsNaming(false)} />
        </div>
      )}
    </li>
  );
};
