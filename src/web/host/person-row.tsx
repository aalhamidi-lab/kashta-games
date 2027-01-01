import { useState } from "react";

import type { PersonView } from "#game/index.ts";
import { arabicNumber, scoreText } from "#web/copy/arabic.ts";
import { NameForm } from "#web/room/name-form.tsx";
import { useAct } from "#web/table/use-table.ts";
import { Button } from "#web/ui/button.tsx";
import { ConfirmButton } from "#web/ui/confirm-button.tsx";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/host/people-panel.module.css";

const noteFor = ({ isHost, hasPhone, isHere }: PersonView) => {
  // why: around one phone everybody is only a name.
  if (!hasPhone) return "";
  const place = isHere ? "" : "الجوال مو متصل";
  return isHost ? ["مدير", place].filter(Boolean).join(" · ") : place;
};

export const PersonRow = ({ person }: { person: PersonView }) => {
  const act = useAct();
  const { id, name, face, points, hasPhone, isHere, isHost } = person;
  const note = noteFor(person);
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
            question="أكيد؟ الإدارة بينكم"
            onConfirm={() => void act({ type: "promote", person: id })}
          >
            نتشارك الإدارة
          </ConfirmButton>
        )}
        <ConfirmButton
          size="small"
          question={`أكيد؟ نطلّع ${name}`}
          onConfirm={() => void act({ type: "unseat", person: id })}
        >
          إخراج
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
