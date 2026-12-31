import { heldText } from "#web/copy/laps.ts";
import { useView } from "#web/table/use-table.ts";

export const HeldNote = ({ className }: { className: string | undefined }) => {
  const view = useView();
  return view.laps.map(lap => (
    <p key={lap.segment} className={className}>
      {heldText(view, lap)}
    </p>
  ));
};
