const WHOLE = 100;
const FEW = 5;
const WIDE_GAP = 15;
const MOST_GAP = 7;

interface Needle {
  person: string;
  // what: where the needle points, and where its face has room to stand, both in parts of a hundred.
  place: number;
  stand: number;
  row: number;
}

const apart = (places: number[], gap: number) => {
  const stands: number[] = [];
  for (const place of places) stands.push(Math.max(place, (stands.at(-1) ?? -gap) + gap));
  return stands;
};

// why: pushing only one way would move a crowd to one side, so each stands halfway between both ways.
const spreadOut = (places: number[], gap: number) => {
  const onward = apart(places, gap);
  const back = apart(
    [...places].reverse().map(place => WHOLE - place),
    gap
  )
    .map(place => WHOLE - place)
    .reverse();
  const middle = onward.map((stand, no) => (stand + (back[no] ?? stand)) / 2);
  const over = Math.max(0, (middle.at(-1) ?? 0) - WHOLE);
  const under = Math.max(0, -(middle[0] ?? 0));
  return middle.map(stand => stand - over + under);
};

// what: a place for every face with none over another. Many of them stand in two rows, by turns.
export const spread = (aims: Record<string, number>): Needle[] => {
  const sorted = Object.entries(aims).sort(([, one], [, other]) => one - other);
  const isFew = sorted.length <= FEW;
  const gap = isFew ? WIDE_GAP : Math.min(MOST_GAP, WHOLE / sorted.length);
  const stands = spreadOut(
    sorted.map(([, place]) => place),
    gap
  );
  return sorted.map(([person, place], no) => ({
    person,
    place,
    stand: stands[no] ?? place,
    row: isFew ? 0 : no % 2,
  }));
};
