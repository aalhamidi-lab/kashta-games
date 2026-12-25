import type { DishView } from "#game/index.ts";
import { Taste } from "#web/stage/dish/taste.tsx";
import { nextCall } from "#web/stage/turn/turn-call.ts";
import { useView } from "#web/table/use-table.ts";

import styles from "#web/stage/dish/dish-stage.module.css";

interface DishStatusProps {
  ask: DishView;
  // what: what to do, until the first letter has something to tell.
  order: string;
  className: string | undefined;
  // what: whose turn it is, for a phone held sideways, where the line above the clock has no room.
  call?: string;
}

export const DishStatus = ({ ask, order, className, call = "" }: DishStatusProps) => {
  const { people } = useView();
  const { tries } = ask;
  const last = tries[tries.length - 1];
  return (
    <p role="status" className={className}>
      {call !== "" && <strong className={styles.call}>{call}</strong>}
      {last === undefined ? <span>{order}</span> : <Taste key={tries.length} last={last} people={people} />}
      <span>{nextCall(ask, people)}</span>
    </p>
  );
};
