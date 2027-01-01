import type { Segment } from "#game/index.ts";
import { SEGMENT_NAME } from "#web/copy/segments.ts";

type Sign =
  | "lock"
  | "eye"
  | "mix"
  | "sound"
  | "trophy"
  | "dice"
  | "edit"
  | "install"
  | "grow"
  | "talk"
  | "new"
  | "tv"
  | "phone";

export type NewsItem = { text: string } & ({ segment: Segment } | { title: string; icon: Sign });

export interface Release {
  no: string;
  // why: a release that is still on the trial copy has no day yet, and gets it when it goes out.
  day: string | null;
  news: NewsItem[];
}

// why: the number on the page comes from here, so no release can go out without saying what is new in it.
const NEWEST: Release = {
  no: "٢٫٠٧",
  day: null,
  news: [
    {
      title: "«مشّها عليهم!» ما تكشفكم",
      icon: "mix",
      text: "إذا كتب اثنين نفس الفكرة بكلام مختلف، تطلع مرة وحدة، فما يكشفكم التكرار. وكل واحد منهم ياخذ النقاط كاملة.",
    },
  ],
};

// what: what players find new, newest first. Each line is for whoever plays, and not for whoever builds.
export const RELEASES: Release[] = [
  NEWEST,
  {
    no: "٢٫٠٦",
    day: "2027-01-01",
    news: [
      { title: "قسم جديد: ألعاب", icon: "dice", text: "المسابقات لمعلوماتكم، والألعاب لحيلتكم وسرعتكم." },
      {
        title: "وش جو اللمّة؟",
        icon: "mix",
        text: "في «خلطة اللمّة» تختارون الجو: حماس أو روقان أو ضحك أو مشكّل. وإذا ما أعجبتكم، «خلطة ثانية» تجيب لكم شي جديد.",
      },
      {
        title: "جاهزة بدون نت",
        icon: "phone",
        text: "تحت «نلعب من جوال واحد» تشوف إذا كمل التحميل، وبعدها تلعبون في أي مكان حتى لو راح النت.",
      },
      { title: "عدّاد التلفزيون مضبوط", icon: "tv", text: "يمشي مع الجوالات، حتى لو نام التلفزيون ورجع." },
      {
        title: "«رمز اللعبة» صار «رمز اللمّة»",
        icon: "edit",
        text: "ومثله «مدير اللمّة». كل شي مكانه، بس الاسم أقرب لجمعتكم.",
      },
    ],
  },
  {
    no: "٢٫٠٥",
    day: "2027-01-01",
    news: [
      { segment: "sketch", text: "واحد يرسم بإصبعه، والباقين يكتبون وش يرسم. والأسرع ياخذ أكثر." },
      { segment: "dial", text: "كلمة وحدة تدلّهم على مكان النجمة، واللي يقرّب أكثر ياخذ أكثر." },
      { segment: "titles", text: "قبل التتويج: لقب لكل واحد منكم على اللي سوّاه الليلة، ومعه السبب." },
      {
        title: "بجوالاتكم أو من جوال واحد",
        icon: "phone",
        text: "المدير يختار قبل اللعب: كل واحد من جواله، أو كلكم من جوال واحد. والتلفزيون يشتغل في الثنتين.",
      },
      {
        title: "رقم سري للدخول",
        icon: "lock",
        text: "اختياري للمدير: اللي يخمّن رمز اللعبة ما يشوف شي لين يكتب الرقم. واللي معه الرابط أو الباركود يدخل على طول.",
      },
      { title: "كم واحد يتفرج؟", icon: "eye", text: "عدد المتفرجين يطلع على زر النقاط، إذا فيه أحد يتفرج." },
      {
        title: "تعرف كم تاخذ قبل ما تلعب",
        icon: "trophy",
        text: "كل فقرة توضّح توزيع نقاطها قبل البداية وفوق السؤال: كم للأول، وكم للباقين، وكم يخصم الغلط.",
      },
      { title: "ختام «من الرابح الأكبر؟»", icon: "new", text: "تشوف كم كسبت وكم خسرت وكم بقي معك." },
      { title: "صناديق الجائزة أكبر", icon: "trophy", text: "على التلفزيون، وتهتز مع الطبل قبل ما تنفتح." },
      { title: "الفايز على طول", icon: "trophy", text: "تضغط «التتويج» ويطلع الفايز مباشرة، بدون انتظار." },
      {
        title: "الجائزة أول، ثم التقييم",
        icon: "talk",
        text: "تقييم اللعبة يطلع بعد ما ينفتح الصندوق، فما ياخذ العين عن الجائزة.",
      },
      { title: "عدّل اسمك", icon: "edit", text: "من بطاقتك أو من صورتك فوق، والمدير يعدّل أي اسم من الإدارة." },
      {
        title: "الفقرات قدام الكل",
        icon: "tv",
        text: "على التلفزيون وعلى جوال كل لاعب وأنتم تنتظرون. اضغط أي فقرة وتشوف طريقتها.",
      },
      {
        title: "الشرح صار خطوات",
        icon: "talk",
        text: "كل فقرة بخطوات قصيرة مرقّمة، ومعها على التلفزيون صورة من داخلها.",
      },
      {
        title: "«لا تملّحها!» صارت أسهل",
        icon: "new",
        text: "تبدأ وبعض حروفها مكشوف، ومعك ٢٠ ثانية بدل ١٠.",
      },
      { title: "اختيارك ما يضيع", icon: "phone", text: "إذا اخترت ونسيت زر التأكيد، ينحسب لك وقت القفل." },
      { title: "المصدر واضح على التلفزيون", icon: "tv", text: "يطلع كبير تحت السؤال مع الجواب." },
    ],
  },
  {
    no: "٢٫٠٤",
    day: "2026-12-31",
    news: [
      { segment: "outsider", text: "كلكم تعرفون السالفة إلا واحد. اسألوا بعض واكشفوه." },
      { segment: "taboo", text: "وصّلوا الكلمة للربع بدون الكلمات الممنوعة." },
      { segment: "bomb", text: "جاوب صح ومرّرها للي بعدك، قبل ما تنفجر عندك." },
      { segment: "bluff", text: "اكتب جواب من راسك، وشف مين يصدّقه." },
      { segment: "funny", text: "كمّل الموقف من راسك، والربع يختارون الأطرف." },
      { segment: "tale", text: "قل سالفة صدق أو من راسك، وشف مين يصدّقك." },
      {
        title: "خلطة اللمّة",
        icon: "mix",
        text: "المدير يقول كم وقتكم وكيف مزاجكم، وتطلع له الفقرات مرتّبة. وإذا ضغط فقرة يشوف طريقتها وصورتها.",
      },
      {
        title: "أصوات جديدة في كل اللعبة",
        icon: "sound",
        text: "لكل ضغطة صوت خفيف، وإذا جا دورك يدق جوالك. وتنقفل كلها من زر الصوت داخل اللعبة.",
      },
      {
        title: "مستوى الصعوبة لكل فقرة",
        icon: "edit",
        text: "المدير يختار قبل البداية: منوّع أو سهل أو متوسط أو صعب، على حسب أعماركم.",
      },
      { segment: "verse", text: "١٠٢ آية جديدة بثلاث درجات، والصعب آيات تتشابه، ومع الجواب تعرف كل خيار من أي سورة." },
      {
        title: "ما ينظلم أحد إذا انقطعت الفقرة",
        icon: "trophy",
        text: "نقاط اللفّة ما تثبت لين ياخذ الكل دوره. وإذا وقفتوا، تبقى علامة على الفقرة وتكمّلونها متى ما تبون.",
      },
      {
        title: "اللي بدون جوال له دور",
        icon: "phone",
        text: "في البالون والجلد ووين الكلمة: يلعب من جوال المدير، بعدد الأدوار نفسها.",
      },
      { title: "التقييم صار أعدل", icon: "talk", text: "تنحسب الدرجة اللي في النص، فدرجة وحدة بعيدة ما تخرّب." },
      { title: "«أسرع إجابة» صارت أعدل", icon: "trophy", text: "الفوز لأول ضغطة صح، والنت البطيء ننتظره لين ثانيتين." },
      {
        title: "اللعبة صارت تتحرك",
        icon: "new",
        text: "ستارة لكل فقرة، ورشّة ملح مع الجواب الصح، والترتيب يتبدّل قدامكم.",
      },
      { title: "شاشة كاملة بضغطة", icon: "grow", text: "الأيقونة الشفافة في الزاوية، على التلفزيون والكمبيوتر." },
      { title: "الفايز آخر واحد يطلع", icon: "trophy", text: "الثالث، ثم الثاني، ثم طبل، وبعدها الفايز." },
      { title: "رمز على كيفكم", icon: "edit", text: "المدير يقدر يغيّر رمز اللعبة قبل ما يدخل أحد." },
    ],
  },
  {
    no: "٢٫٠٣",
    day: "2026-12-26",
    news: [{ title: "اللعبة بين تطبيقاتك", icon: "install", text: "من «ضيفها لجوالك» في الصفحة الرئيسية، بدون متجر." }],
  },
  {
    no: "٢٫٠٢",
    day: "2026-12-26",
    news: [{ title: "وش أقل فقرة أعجبتكم؟", icon: "talk", text: "سؤال جديد مع التقييم، وعلى جوابكم نحسّن الفقرات." }],
  },
  {
    no: "٢٫٠١",
    day: "2026-12-26",
    news: [
      { segment: "land", text: "رتّب الحروف، واعرف المكان من بلادنا." },
      { segment: "prophet", text: "تلميح بعد تلميح، لين تعرف من هو." },
      { segment: "recall", text: "شفها زين، ثم اختر اللي شفته." },
      { segment: "search", text: "دوّر الكلمات المخبّية بين الحروف." },
      { title: "صناديق الجائزة", icon: "trophy", text: "الفايز يختار صندوق من ثلاثة، وفيه جائزته." },
    ],
  },
  {
    no: "٢٫٠٠",
    day: "2026-12-25",
    news: [
      { title: "ملح اللمّة من جديد", icon: "new", text: "رسوم وشخصيات جديدة، وكل واحد يلعب من جواله." },
      { title: "شاشة للتلفزيون", icon: "tv", text: "افتح اللعبة على الشاشة الكبيرة، والربع يشوفون السؤال والنقاط." },
      { title: "تلعب من جوال واحد", icon: "phone", text: "بدون رابط ولا تسجيل، وتشتغل حتى لو راح النت." },
    ],
  },
];

export const releaseName = (no: string) => `الإصدار ${no}`;
export const RELEASE_NO = NEWEST.no;
export const VERSION = releaseName(RELEASE_NO);

export const titleOf = (item: NewsItem) => ("segment" in item ? SEGMENT_NAME[item.segment] : item.title);

const FRESH_RELEASES = 3;

const FRESH = new Set(
  RELEASES.slice(0, FRESH_RELEASES).flatMap(({ news }) =>
    news.flatMap(item => ("segment" in item ? [item.segment] : []))
  )
);

// why: the host chooses what is played, and has no time to read what is new while people wait.
export const isNewSegment = (segment: Segment) => FRESH.has(segment);

// what: the releases without the segments that the owner has taken away, since nobody could play them.
export const releasesWithout = (removed: readonly Segment[]) =>
  RELEASES.map(({ no, day, news }) => ({
    no,
    day,
    news: news.filter(item => !("segment" in item && removed.includes(item.segment))),
  })).filter(({ news }) => news.length > 0);
