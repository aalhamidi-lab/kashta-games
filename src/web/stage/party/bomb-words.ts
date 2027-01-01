import type { BombView, PersonView } from "#game/index.ts";
import { bombPoints, SAFE_POINTS } from "#game/index.ts";
import { arabicNumber, counted, type CountedNoun } from "#web/copy/arabic.ts";
import { inWords, namesOf, signed } from "#web/stage/awards.ts";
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
  const at = people.find(({ id }) => id === bomb.holder);
  if (at?.hasPhone === true && !at.isHere) return `النت قاطع عند ${at.name}، والمدير يمرّرها`;
  const next = nextOf(bomb, people);
  return next === me ? "أنت الجاي، استعد!" : `الدور الجاي: ${nameOf(people, next)}`;
};

export const lostText = ({ lost }: BombView, people: PersonView[]) =>
  lost.length === 0 ? [] : [`انفجرت عند ${inWords(namesOf(people, [...new Set(lost)]))}`];

const PASSES: CountedNoun = { one: "تمريرة", two: "تمريرتين", few: "تمريرات", many: "تمريرة" };

// why: at a full table the list is longer than a phone, and everyone looks for themselves first.
export const bombGains = (bomb: BombView, { people, me }: Seen) =>
  bomb.order
    .flatMap(id => {
      const person = people.find(one => one.id === id && !one.isGone);
      if (person === undefined) return [];
      const passes = bomb.passes[id] ?? 0;
      const points = bombPoints(bomb, id);
      return {
        person,
        points,
        text: passes === 0 ? "بدون تمرير" : counted(passes, PASSES),
        gain: points === 0 ? "صفر" : signed(points),
      };
    })
    .sort((one, other) => Number(other.person.id === me) - Number(one.person.id === me) || other.points - one.points);
