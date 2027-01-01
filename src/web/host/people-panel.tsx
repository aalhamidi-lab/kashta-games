import { arabicNumber } from "#web/copy/arabic.ts";
import { AddName } from "#web/host/add-name.tsx";
import { Dismissed } from "#web/host/dismissed.tsx";
import { DoorKeyButton } from "#web/host/door-key-button.tsx";
import { PersonRow } from "#web/host/person-row.tsx";
import { WayChoice } from "#web/host/way-choice.tsx";
import { WatchersLine } from "#web/room/watchers-line.tsx";
import { undoText } from "#web/stage/awards.ts";
import { useAct, useTable, useView } from "#web/table/use-table.ts";
import { Button } from "#web/ui/button.tsx";
import { ConfirmButton } from "#web/ui/confirm-button.tsx";
import { Icon } from "#web/ui/icon.tsx";

import styles from "#web/host/people-panel.module.css";

export const PeoplePanel = () => {
  const act = useAct();
  const { isSolo } = useTable();
  const { people, settings, lastAward, isOnePhone } = useView();
  const seated = people.filter(({ isGone }) => !isGone);
  const lastName = people.find(({ id }) => id === lastAward?.person)?.name;
  // why: the button is always there, so the list does not move when the first points are given.
  const undoable = lastAward === null || lastName === undefined ? null : undoText(lastAward.points, lastName);
  if (seated.length === 0) {
    return (
      <>
        {!isSolo && <WayChoice />}
        {isOnePhone && <AddName />}
        <DoorKeyButton />
        <p className={styles.empty}>ما فيه لاعبين لين الحين</p>
        <WatchersLine />
        <Dismissed />
      </>
    );
  }
  return (
    <>
      {!isSolo && <WayChoice />}
      {isOnePhone && <AddName />}
      <Button tone="mist" size="small" disabled={undoable === null} onClick={() => void act({ type: "undo" })}>
        <Icon name="undo" />
        {undoable ?? "تراجع عن آخر نقاط"}
      </Button>
      <ul
        className={styles.list}
        aria-label={`اللاعبين ${arabicNumber(seated.length)} من ${arabicNumber(settings.seats)}`}
      >
        {seated.map(person => (
          <PersonRow key={person.id} person={person} />
        ))}
      </ul>
      <WatchersLine />
      <Dismissed />
      <DoorKeyButton />
      <ConfirmButton size="small" question="أكيد؟ تنمسح النقاط" onConfirm={() => void act({ type: "clearPoints" })}>
        صفّر النقاط
      </ConfirmButton>
    </>
  );
};
