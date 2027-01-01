import { GIVER_POINTS, MOST_GIVER_POINTS, pointsForAim, type Award, type DialView } from "#game/index.ts";
import { counted, POINTS, type CountedNoun } from "#web/copy/arabic.ts";

// what: everyone with what their needle was worth, the nearest first.
export const aimsPaid = ({ aims, target }: Pick<DialView, "aims" | "target">): Award[] =>
  target === null
    ? []
    : Object.entries(aims)
        .sort(([, one], [, other]) => Math.abs(one - target) - Math.abs(other - target))
        .map(([person, place]) => ({ person, points: pointsForAim(target, place) }));

const nearIn = (dial: Pick<DialView, "aims" | "target">) => aimsPaid(dial).filter(({ points }) => points > 0);

const giverPaid = (dial: Pick<DialView, "aims" | "target">) =>
  Math.min(nearIn(dial).length * GIVER_POINTS, MOST_GIVER_POINTS);

export const dialPaid = (dial: Pick<DialView, "aims" | "target" | "giver">): Award[] => {
  const near = nearIn(dial);
  return near.length === 0 ? [] : [...near, { person: dial.giver, points: giverPaid(dial) }];
};

const PEOPLE: CountedNoun = { one: "واحد", two: "اثنين", few: "أشخاص", many: "شخص" };

export const shownText = (dial: DialView, me: string | null) => {
  if (dial.hint === "") return "خلص الوقت قبل ما تنكتب الكلمة";
  const near = nearIn(dial).length;
  if (near === 0) return "ما أحد قرّب";
  if (me === dial.giver) return `قرّب ${counted(near, PEOPLE)}، وأخذت ${counted(giverPaid(dial), POINTS)}`;
  const mine = aimsPaid(dial).find(({ person }) => person === me);
  if (mine === undefined) return `قرّب ${counted(near, PEOPLE)}`;
  return mine.points === 0 ? "بعيد شوي هالمرة" : `قرّبت! أخذت ${counted(mine.points, POINTS)}`;
};
