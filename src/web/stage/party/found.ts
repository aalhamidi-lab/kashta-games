import { FOOLED_POINTS, TRUTH_POINTS, type BluffFound, type BluffView, type PersonView } from "#game/index.ts";
import { counted, POINTS, type CountedNoun } from "#web/copy/arabic.ts";
import { inWords, namesOf } from "#web/stage/awards.ts";

const FRIENDS: CountedNoun = { one: "واحد", two: "اثنين", few: "أشخاص", many: "شخص" };

export const truthIn = ({ found }: BluffView) => found.find(({ kind }) => kind === "true");

// what: what was made up, starting with what fooled the most.
export const liesIn = ({ found }: BluffView) =>
  found.filter(({ kind }) => kind !== "true").sort((one, other) => other.voters.length - one.voters.length);

// why: the styles bring the answers out at this pace, and nothing else may tell the truth before they do.
const UNVEIL_STEP_MS = 800;
export const unveilMs = ({ found }: BluffView) => (found.length + 0.5) * UNVEIL_STEP_MS;

// what: what this one question brought somebody.
export const paidIn = ({ found }: BluffView, person: string) =>
  found.reduce((total, { kind, authors, voters }) => {
    if (kind === "true") return voters.includes(person) ? total + TRUTH_POINTS : total;
    return authors.includes(person) ? total + voters.length * FOOLED_POINTS : total;
  }, 0);

export const authorText = ({ authors, kind }: BluffFound, people: PersonView[]) =>
  kind === "ours" ? "من عندنا" : `من ${inWords(namesOf(people, authors)) || "لاعب طلع"}`;

export const knewText = (view: BluffView, people: PersonView[]) => {
  const knew = truthIn(view)?.voters ?? [];
  if (knew.length === 0) return "ما أحد اختاره!";
  const paid = counted(TRUTH_POINTS, POINTS);
  return `اختيار ${inWords(namesOf(people, knew))}، ${paid}${knew.length > 1 ? " لكل واحد" : ""}`;
};

export const fooledText = ({ kind, voters }: BluffFound, people: PersonView[]) => {
  if (voters.length === 0) return "ما مشى على أحد";
  const paid = kind === "ours" ? "" : `، والجواب جاب ${counted(voters.length * FOOLED_POINTS, POINTS)}`;
  return `مشى على ${inWords(namesOf(people, voters))}${paid}`;
};

const trickedText = ({ kind, authors }: BluffFound, people: PersonView[]) =>
  kind === "ours" ? "مشى عليك جوابنا!" : `مشى عليك جواب ${inWords(namesOf(people, authors)) || "لاعب طلع"}!`;

export const mineText = (view: BluffView, me: string | null, people: PersonView[]) => {
  if (me === null || !view.order.includes(me)) return null;
  const isRight = truthIn(view)?.voters.includes(me) ?? false;
  const fooled = liesIn(view)
    .filter(({ authors }) => authors.includes(me))
    .reduce((total, { voters }) => total + voters.length, 0);
  const own = fooled === 0 ? null : `جوابك المخترع مشى على ${counted(fooled, FRIENDS)}`;
  const believed = liesIn(view).find(({ voters }) => voters.includes(me));
  const took = `وأخذت ${counted(paidIn(view, me), POINTS)}`;
  if (isRight) return own === null ? `جوابك صح، ${took}!` : `جوابك صح، و${own}، ${took}!`;
  if (own !== null) return `${own}، ${took}!`;
  return believed === undefined ? null : trickedText(believed, people);
};
