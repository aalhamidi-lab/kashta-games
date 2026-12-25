import type { AskView, PersonView } from "#game/index.ts";
import { arabicNumber } from "#web/copy/arabic.ts";

export const namesOf = (people: PersonView[], ids: string[]) =>
  ids.flatMap(id => people.find(person => person.id === id)?.name ?? []);

export const pointsOf = ({ awards }: AskView, person: string | null) =>
  awards.find(award => award.person === person)?.points ?? 0;

export const inWords = (names: string[]) => new Intl.ListFormat("ar", { type: "conjunction" }).format(names);

export const signed = (points: number) => `${points < 0 ? "–" : "+"}${arabicNumber(Math.abs(points))}`;

export const undoText = (points: number, name: string) => `تراجع عن ${signed(points)} لـ${name}`;

// why: the host gives points by hand to whoever has no phone, so only the phones are known to have missed it.
export const nobodyText = (people: PersonView[]) =>
  people.some(({ hasPhone, isGone }) => !hasPhone && !isGone) ? "ما أحد جابها صح من جواله" : "ما أحد جابها صح";
