import type { Link } from "#web/table/table.ts";
import { Message } from "#web/ui/message.tsx";

const WORDS = {
  noRoom: {
    title: "وين راحت؟",
    text: "اللعبة مو موجودة. تأكد من الرمز أو ابدأ لعبة جديدة. واللعبة اللي ما أحد فتحها شهر كامل تنمسح.",
  },
  noCookies: {
    title: "متصفحك مقفّل الذاكرة",
    text: "اللعبة تحتاج «الكوكيز» عشان تعرف جوالك إذا رجعت. فعّلها أو افتح الرابط من متصفح ثاني.",
  },
  crowded: { title: "زحمة!", text: "اللعبة فيها ناس كثير، وما بقى مكان لجوال ثاني." },
} as const;

export const LinkProblem = ({ link }: { link: Extract<Link, keyof typeof WORDS> }) => {
  const { title, text } = WORDS[link];
  return <Message title={title} text={text} />;
};
