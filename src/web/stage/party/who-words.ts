import type { GameView, TabooView } from "#game/index.ts";
import { nameOf } from "#web/stage/party/party-words.ts";
import { isPassedAround } from "#web/table/one-phone.ts";

type Around = Pick<GameView, "people" | "me" | "isHost">;

const judgeText = ({ judge }: TabooView, { people, me }: Around) =>
  judge === me ? "وأنت الحكم: تشوف الكلمات الممنوعة معه" : `والحكم ${nameOf(people, judge)}`;

export const whoWords = (taboo: TabooView, view: Around) => {
  const { step, speaker, isDescribing } = taboo;
  const name = nameOf(view.people, speaker);
  if (step === "talking") return { title: `الوصف عند ${name}`, hint: "خمّنوا الكلمة بصوتكم" };
  const judge = judgeText(taboo, view);
  if (speaker === view.me && !isPassedAround(view)) return { title: "دورك توصف!", hint: judge };
  return isDescribing
    ? { title: `عطوا الجوال ${name}`, hint: `${judge}، يشوف الشاشة معه` }
    : { title: `الدور على ${name}`, hint: judge };
};
