import type { Segment } from "#game/index.ts";
import { SEGMENT_NAME } from "#web/copy/segments.ts";

type Sign = "sound" | "trophy" | "edit" | "install" | "talk";

export type NewsItem = { text: string } & ({ segment: Segment } | { title: string; icon: Sign });

export interface Release {
  no: string;
  news: NewsItem[];
}

// why: the number on the page comes from here, so no release can go out without saying what is new in it.
const NEWEST: Release = {
  no: "٢٫٠٥",
  news: [
    {
      title: "أصوات في كل اللعبة",
      icon: "sound",
      text: "لكل ضغطة وبطاقة صوتها، وإذا جاء دورك يدق لك الجوال. وتنقفل من زر الصوت.",
    },
  ],
};

// what: what players find new, newest first. Each line is for whoever plays, and not for whoever builds.
export const RELEASES: Release[] = [
  NEWEST,
  {
    no: "٢٫٠٤",
    news: [
      { segment: "outsider", text: "كلكم تعرفون السالفة إلا واحد. اسألوا بعض واكشفوه." },
      { segment: "taboo", text: "وصّل الكلمة لربعك بدون الكلمات الممنوعة." },
      { title: "السباق صار أعدل", icon: "trophy", text: "الفوز للي ضغط أول، حتى لو كان النت عنده بطيء." },
      { title: "رمز على كيفكم", icon: "edit", text: "المدير يقدر يغيّر رمز اللعبة قبل ما يدخل أحد." },
    ],
  },
  {
    no: "٢٫٠٣",
    news: [
      { title: "اللعبة بين تطبيقاتك", icon: "install", text: "من «ضيفها لجوالك» في الصفحة الرئيسية، بدون متجر." },
      { title: "رأيك في السهرة", icon: "talk", text: "مع التتويج تقييم من ١٠، وأكثر فقرة أعجبتك وأقلها." },
    ],
  },
];

export const VERSION = `الإصدار ${NEWEST.no}`;

export const titleOf = (item: NewsItem) => ("segment" in item ? SEGMENT_NAME[item.segment] : item.title);

// what: the releases without the segments that the owner has taken away, since nobody could play them.
export const releasesWithout = (removed: readonly Segment[]) =>
  RELEASES.map(({ no, news }) => ({
    no,
    news: news.filter(item => !("segment" in item && removed.includes(item.segment))),
  })).filter(({ news }) => news.length > 0);
