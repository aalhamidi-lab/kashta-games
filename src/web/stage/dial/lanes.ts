interface Needle {
  person: string;
  place: number;
}

const LEAST_GAP = 12;

// why: two needles in one place would hide each other, so the second stands in a row above the first.
export const inLanes = (aims: Record<string, number>) => {
  const sorted: Needle[] = Object.entries(aims)
    .map(([person, place]) => ({ person, place }))
    .sort((one, other) => one.place - other.place);
  const ends: number[] = [];
  return sorted.map(needle => {
    const free = ends.findIndex(end => needle.place - end >= LEAST_GAP);
    const lane = free === -1 ? ends.length : free;
    ends[lane] = needle.place;
    return { person: needle.person, place: needle.place, lane };
  });
};
