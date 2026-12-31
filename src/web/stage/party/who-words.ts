import type { GameView, TabooView } from "#game/index.ts";
import { nameOf } from "#web/stage/party/party-words.ts";
import { isOnOnePhone } from "#web/table/one-phone.ts";

type Around = Pick<GameView, "people" | "me" | "isHost">;

const judgeText = ({ judge }: TabooView, { people, me }: Around) =>
  judge === me
    ? "وأنت الحكم: إذا انقالت كلمة ممنوعة، اضغط «انقالت!»"
    : `والحكم ${nameOf(people, judge)}، وعنده زر «انقالت!»`;

export const whoWords = (taboo: TabooView, view: Around) => {
  const { step, speaker, isDescribing, isJudging } = taboo;
  const name = nameOf(view.people, speaker);
  if (step === "talking") return { title: `الوصف عند ${name}`, hint: "خمّنوا الكلمة بصوتكم" };
  const judge = judgeText(taboo, view);
  const hint = isDescribing && isJudging ? `${judge}. وتشوفون الشاشة سوا` : judge;
  if (speaker === view.me && !isOnOnePhone(view)) return { title: "دورك توصف!", hint };
  return { title: isDescribing ? `عطوا ${name} الجوال` : `الدور على ${name}`, hint };
};
