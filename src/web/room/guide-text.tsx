import type { Segment } from "#game/index.ts";
import { leftWords } from "#web/copy/laps.ts";
import { useView } from "#web/table/use-table.ts";

interface GuideTextProps {
  segment: Segment;
  guide: string;
  className: string | undefined;
  leftClass: string | undefined;
}

// why: whoever comes back to a lap that was cut knows how to play, and wants to know who is left.
export const GuideText = ({ segment, guide, className, leftClass }: GuideTextProps) => {
  const view = useView();
  const lap = view.laps.find(one => one.segment === segment);
  if (lap === undefined) return <p className={className}>{guide}</p>;
  const { title, detail } = leftWords(view, lap);
  return (
    <p className={leftClass}>
      <strong>{title}</strong>
      <span>{detail}</span>
    </p>
  );
};
