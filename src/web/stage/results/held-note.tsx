import { endedElsewhere, excusedText, heldLaps, heldText } from "#web/copy/laps.ts";
import { useView } from "#web/table/use-table.ts";

export const HeldNote = ({ className }: { className: string | undefined }) => {
  const view = useView();
  const { excused, segment, stage } = view;
  // why: the page of a segment whose lap was cut says the same thing at the top.
  const laps = heldLaps(view).filter(lap => stage !== null || lap.segment !== segment);
  const ended = endedElsewhere(view);
  return (
    <>
      {ended !== null && <p className={className}>{ended}</p>}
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
