import type { BombView, PersonView } from "#game/index.ts";
import { SAFE_POINTS } from "#game/index.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { inWords, namesOf } from "#web/stage/awards.ts";
import { nameOf } from "#web/stage/party/party-words.ts";

interface Seen {
  people: PersonView[];
  me: string | null;
}

export const holderText = ({ step, holder, lost }: BombView, { people, me }: Seen) => {
  if (step === "boom") {
    const last = lost[lost.length - 1] ?? holder;
    return last === me ? "انفجرت عندك!" : `انفجرت عند ${nameOf(people, last)}!`;
  }
  const at = step === "ready" ? "تبدأ" : "القنبلة";
  return holder === me ? `${at} عندك!` : `${at} عند ${nameOf(people, holder)}`;
};

const nextOf = ({ order, holder }: BombView, people: PersonView[]) => {
  const here = order.filter(id => people.some(person => person.id === id && !person.isGone));
  return here[(here.indexOf(holder) + 1) % here.length] ?? holder;
};

export const bombHint = (bomb: BombView, { people, me }: Seen) => {
  const { step } = bomb;
  if (step === "ready") return "جواب صح يمرّرها، والغلط يوقفك لحظة";
  if (step === "boom") return `والباقين لكل واحد ${arabicNumber(SAFE_POINTS)} نقاط`;
  const next = nextOf(bomb, people);
  return next === me ? "أنت الجاي، استعد!" : `الجاي: ${nameOf(people, next)}`;
};

export const lostText = ({ lost }: BombView, people: PersonView[]) =>
  lost.length === 0 ? [] : [`انفجرت عند ${inWords(namesOf(people, [...new Set(lost)]))}`];
