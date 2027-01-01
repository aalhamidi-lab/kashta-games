import { BELIEVED_POINTS, JUDGED_POINTS, type PersonView, type TaleView } from "#game/index.ts";
import { counted, POINTS } from "#web/copy/arabic.ts";
import { inWords, namesOf } from "#web/stage/awards.ts";
import { nameOf } from "#web/stage/party/party-words.ts";

const KIND_NAME = { true: "صدق", false: "هياط" } as const;
export const kindOf = (isTrue: boolean) => KIND_NAME[isTrue ? "true" : "false"];

const votersOf = ({ votes }: TaleView, wanted: boolean) => Object.keys(votes).filter(id => votes[id] === wanted);

const wrongIn = (tale: TaleView) => (tale.isTrue === null ? [] : votersOf(tale, !tale.isTrue));
const rightIn = (tale: TaleView) => (tale.isTrue === null ? [] : votersOf(tale, tale.isTrue));

// why: the stamp falls on it after the drum, and the points and the names wait for it.
export const STAMP_MS = 1500;

export const talePaid = (tale: TaleView, person: string) => {
  if (person === tale.teller) return wrongIn(tale).length * BELIEVED_POINTS;
  return rightIn(tale).includes(person) ? JUDGED_POINTS : 0;
};

const FRIENDS = { one: "واحد", two: "اثنين", few: "أشخاص", many: "شخص" };

const took = (tale: TaleView, person: string) => `وأخذت ${counted(talePaid(tale, person), POINTS)}`;

export const taleVerdict = (tale: TaleView, me: string | null) => {
  const fooled = wrongIn(tale).length;
  if (me === tale.teller)
    return fooled === 0 ? "ما مشت على أحد" : `مشت على ${counted(fooled, FRIENDS)}، ${took(tale, me)}!`;
  if (me === null || !(me in tale.votes)) return null;
  return rightIn(tale).includes(me) ? `حكمك صح، ${took(tale, me)}!` : "مشت عليك!";
};

const listed = (people: PersonView[], ids: string[]) => inWords(namesOf(people, ids));

export const judgesText = (tale: TaleView, people: PersonView[]) => {
  const right = listed(people, rightIn(tale));
  const wrong = listed(people, wrongIn(tale));
  if (right === "" && wrong === "") return ["ما أحد صوّت"];
  return [
    right === "" ? "ولا واحد حكمه صح" : `الحكم الصح ${counted(JUDGED_POINTS, POINTS)}: ${right}`,
    ...(wrong === "" ? [] : [`مشت على: ${wrong}، والسالفة جابت ${counted(talePaid(tale, tale.teller), POINTS)}`]),
  ];
};

export const taleTitle = (tale: TaleView, people: PersonView[], me: string | null) => {
  const name = nameOf(people, tale.teller);
  if (tale.step === "ready") return tale.teller === me ? "جا دورك!" : `الدور على ${name}`;
  return `السالفة عند ${name}`;
};
