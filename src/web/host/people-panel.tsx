import { arabicNumber } from "#web/copy/arabic.ts";
import { AddGuest } from "#web/host/add-guest.tsx";
import { PersonRow } from "#web/host/person-row.tsx";
import { useAct, useView } from "#web/table/use-table.ts";
import { Button } from "#web/ui/button.tsx";
import { ConfirmButton } from "#web/ui/confirm-button.tsx";
import { Icon } from "#web/ui/icon.tsx";

import styles from "#web/host/people-panel.module.css";

export const PeoplePanel = () => {
  const act = useAct();
  const { people, settings, lastAward } = useView();
  const seated = people.filter(({ isGone }) => !isGone);
  const lastName = people.find(({ id }) => id === lastAward?.person)?.name;
  return (
    <>
      <AddGuest />
      {lastAward !== null && lastName !== undefined && (
        <Button tone="mist" size="small" onClick={() => void act({ type: "undo" })}>
          <Icon name="undo" />
          {`تراجع عن +${arabicNumber(lastAward.points)} لـ${lastName}`}
        </Button>
      )}
      {seated.length === 0 ? (
        <p className={styles.empty}>ما فيه لاعبين لين الحين</p>
      ) : (
        <ul
          className={styles.list}
          aria-label={`اللاعبين ${arabicNumber(seated.length)} من ${arabicNumber(settings.seats)}`}
        >
          {seated.map(person => (
            <PersonRow key={person.id} person={person} />
          ))}
        </ul>
      )}
      {seated.length > 0 && (
        <ConfirmButton size="small" question="أكيد؟ تنمسح النقاط" onConfirm={() => void act({ type: "clearPoints" })}>
          صفّر النقاط
        </ConfirmButton>
      )}
    </>
  );
};
