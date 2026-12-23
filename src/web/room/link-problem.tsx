import type { Problem } from "#web/table/table.ts";
import { Message } from "#web/ui/message.tsx";

const WORDS: Record<Problem, { title: string; text: string; canRetry: boolean }> = {
  noRoom: {
    title: "وين راحت؟",
    text: "اللعبة مو موجودة. تأكد من الرمز أو ابدأ لعبة جديدة. واللعبة اللي ما أحد فتحها شهر كامل تنمسح.",
    canRetry: false,
  },
  noCookies: {
    title: "متصفحك مقفّل الذاكرة",
    text: "اللعبة تحتاج «الكوكيز» عشان تعرف جوالك إذا رجعت. فعّلها أو افتح الرابط من متصفح ثاني.",
    canRetry: true,
  },
  crowded: { title: "زحمة!", text: "اللعبة فيها ناس كثير، وما بقى مكان لجوال ثاني.", canRetry: true },
  oldPage: { title: "فيه نسخة أحدث", text: "حدّث الصفحة وتكمل من مكانك.", canRetry: true },
};

export const LinkProblem = ({ link }: { link: Problem }) => {
  const { title, text, canRetry } = WORDS[link];
  return <Message title={title} text={text} canRetry={canRetry} />;
};
