import { ARTIST_POINTS, LATER_SKETCH_POINTS, MOST_ARTIST_POINTS, SKETCH_POINTS, type SketchView } from "#game/index.ts";
import { counted, POINTS, type CountedNoun } from "#web/copy/arabic.ts";

const artistPaid = ({ found }: Pick<SketchView, "found">) => Math.min(found.length * ARTIST_POINTS, MOST_ARTIST_POINTS);

// what: whoever knew it with their points, the first of them first, and whoever drew it at the end.
export const sketchPaid = ({ found, artist }: Pick<SketchView, "found" | "artist">) =>
  found.length === 0
    ? []
    : [
        ...found.map((person, place) => ({ person, points: SKETCH_POINTS[place] ?? LATER_SKETCH_POINTS })),
        { person: artist, points: artistPaid({ found }) },
      ];

const PEOPLE: CountedNoun = { one: "واحد", two: "اثنين", few: "أشخاص", many: "شخص" };

export const shownText = (sketch: SketchView, me: string | null) => {
  const { found, artist } = sketch;
  if (found.length === 0) return "ما أحد عرفها";
  if (me === artist) return `عرفها ${counted(found.length, PEOPLE)}، وأخذت ${counted(artistPaid(sketch), POINTS)}`;
  const mine = sketchPaid(sketch).find(({ person }) => person === me);
  return mine === undefined ? `عرفها ${counted(found.length, PEOPLE)}` : `كفو! أخذت ${counted(mine.points, POINTS)}`;
};
