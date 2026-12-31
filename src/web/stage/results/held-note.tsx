import { excusedText, heldText } from "#web/copy/laps.ts";
import { useView } from "#web/table/use-table.ts";

export const HeldNote = ({ className }: { className: string | undefined }) => {
  const view = useView();
  const { laps, excused } = view;
  return (
    <>
      {laps.map(lap => (
        <p key={lap.segment} className={className}>
          {heldText(view, lap)}
        </p>
      ))}
      {excused.map(away => (
        <p key={away.segment} className={className}>
          {excusedText(view, away)}
        </p>
      ))}
    </>
  );
};
