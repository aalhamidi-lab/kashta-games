import { LAUGH_POINTS, type FunnyFound, type FunnyView, type PersonView } from "#game/index.ts";
import { counted, POINTS, VOTES } from "#web/copy/arabic.ts";
import { inWords, namesOf } from "#web/stage/awards.ts";

const mostIn = ({ found }: FunnyView) => Math.max(0, ...found.map(({ voters }) => voters.length));

// what: what most of them laughed at. There may be more than one, or none when nobody has voted.
export const funniestIn = (view: FunnyView) => {
  const most = mostIn(view);
  return most === 0 ? [] : view.found.filter(({ voters }) => voters.length === most);
};

// what: the others, from the least laughed at to the most.
export const othersIn = (view: FunnyView) => {
  const best = new Set(funniestIn(view).map(({ id }) => id));
  return view.found.filter(({ id }) => !best.has(id)).sort((one, other) => one.voters.length - other.voters.length);
};

// why: the styles bring the endings out at this pace, and nothing else may tell the funniest before they do.
const UNVEIL_STEP_MS = 800;
export const laughMs = (view: FunnyView) => (othersIn(view).length + 1.5) * UNVEIL_STEP_MS;

export const laughsPaid = ({ found }: FunnyView, person: string) =>
  found.reduce((total, one) => (one.authors.includes(person) ? total + one.voters.length * LAUGH_POINTS : total), 0);

export const writerText = ({ authors }: FunnyFound, people: PersonView[]) =>
  `من ${inWords(namesOf(people, authors)) || "لاعب طلع"}`;

// why: nobody needs to read before everyone that their ending made no one laugh.
export const laughText = ({ voters }: FunnyFound, people: PersonView[]) =>
  voters.length === 0
    ? null
    : `ضحّكت ${inWords(namesOf(people, voters))}، ${counted(voters.length * LAUGH_POINTS, POINTS)}`;

export const myLaughs = (view: FunnyView, me: string | null) => {
  const { found } = view;
  const mine = me === null ? undefined : found.find(({ authors }) => authors.includes(me));
  if (me === null || mine === undefined || mine.voters.length === 0) return null;
  return `تكملتك أخذت ${counted(mine.voters.length, VOTES)}، وعليها ${counted(laughsPaid(view, me), POINTS)}!`;
};
