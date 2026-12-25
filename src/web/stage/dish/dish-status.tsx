import type { DishView } from "#game/index.ts";
import { Taste } from "#web/stage/dish/taste.tsx";
import { nextCall } from "#web/stage/turn/turn-call.ts";
import { useView } from "#web/table/use-table.ts";

interface DishStatusProps {
  ask: DishView;
  // what: what to do, until the first letter has something to tell.
  order: string;
  className: string | undefined;
}

export const DishStatus = ({ ask, order, className }: DishStatusProps) => {
  const { people } = useView();
  const { tries } = ask;
  const last = tries[tries.length - 1];
  return (
    <p role="status" className={className}>
      {last === undefined ? <span>{order}</span> : <Taste key={tries.length} last={last} people={people} />}
      <span>{nextCall(ask, people)}</span>
    </p>
  );
};
