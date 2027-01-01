import type { Refusal } from "#game/index.ts";
import type { Problem } from "#web/table/table.ts";

export const REFUSAL_TEXT: Record<Refusal, string> = {
  notHost: "هذي لمدير اللعبة بس",
  notSeated: "سجّل اسمك أول",
  alreadySeated: "أنت مسجّل من قبل",
  nameEmpty: "اكتب اسمك",
  nameTaken: "الاسم عند لاعب متصل الحين. اكتب اسم ثاني أو سكّر اللعبة من جوالك الثاني",
  nameAway: "فيه لاعب بنفس الاسم",
  tableFull: "اكتمل عدد اللاعبين، تقدر تتفرج",
  onePhone: "اللعب الحين من جوال المدير، وأنت تتفرج من هنا",
  ownPhones: "اللعب من جوالاتكم، وكل واحد يدخل بالرابط أو الرمز",
  dismissed: "المدير طلّعك من هذي السهرة. إذا كان بالغلط، قل له يسمح لك ترجع",
  unknownPerson: "هذا اللاعب مو موجود",
  faceTaken: "هذي الشخصية مأخوذة، اختر غيرها",
  noPlayers: "ما فيه لاعبين. ضف لاعبين أول",
  nothingPlayed: "ما فيه شي ينحسب للحين. العبوا مسابقة أول، وبعدها الألقاب",
  needsThreePlayers: "هذي الفقرة تبي ٣ لاعبين أو أكثر",
  needsTwoPlayers: "هذي الفقرة تحتاج لاعبين اثنين على الأقل",
  nothingLeft: "ما فيه شي يناسب إعداداتك. غيّر الفئات أو المستوى",
  noSegment: "اختر فقرة أول",
  segmentRemoved: "هذي الفقرة انحذفت من اللعبة، اختر غيرها",
  tooEarly: "لحظة، ما بدأ السؤال",
  late: "انقفل السؤال، سبقوك",
  alreadyAnswered: "جاوبت من قبل",
  notYourTurn: "ما هو دورك",
  movedOn: "اللعبة مشت لخطوة ثانية",
  boomed: "انفجرت قبل جوابك!",
  nearTruth: "هذا قريب مرة من الجواب الصحيح! اكتب جواب بعيد عنه",
  sameAsTruth: "هذا هو الجواب الصحيح! اكتب جواب غيره من راسك",
  hintHasNumber: "بدون أرقام، اكتب كلمة تدلّهم",
  hintTooLong: "كلمة وحدة، أو ثنتين بالكثير",
  nearlyIt: "قريبة مرة! اكتب الكلمة لحالها",
  hintHasEnd: "هذي مكتوبة على الشريط، اكتب غيرها",
  ownAnswer: "هذا جوابك أنت، اختر غيره",
  notNice: "فيها كلمة ما تناسب اللمّة، اكتب غيرها",
  stillChoosing: "لحظة، أكثرهم ما اختار للحين",
  phoneIsHere: "الجوال مفتوح الحين. كمّلوا اللفّة ويجي الدور",
  hostIsHere: "اللعبة لها مدير الحين",
  unreadable: "ما ضبطت. حدّث الصفحة وجرّب مرة ثانية",
};

export const LINK_TEXT: Record<Problem, { title: string; text: string; canRetry: boolean }> = {
  noRoom: {
    title: "وين راحت؟",
    text: "اللعبة مو موجودة. تأكد من الرمز أو ابدأ لعبة جديدة. واللعبة اللي ما أحد فتحها شهر كامل تنمسح.",
    canRetry: false,
  },
  noCookies: {
    title: "الكوكيز مقفلة في متصفحك",
    text: "اللعبة تحتاج «الكوكيز» عشان تعرف جوالك إذا رجعت. فعّلها أو افتح الرابط من متصفح ثاني.",
    canRetry: true,
  },
  locked: { title: "اللعبة برقم سري", text: "اكتب الرقم السري، تلقاه عند مدير اللعبة.", canRetry: false },
  wrongKey: { title: "الرقم غلط", text: "اسأل مدير اللعبة عنه، وجرّب مرة ثانية.", canRetry: false },
  sentOut: {
    title: "الدخول موقوف",
    text: "مدير اللعبة وقّف دخول هذا الجوال. إذا كان بالغلط، اطلب منه يسمح لك.",
    canRetry: true,
  },
  lastRoom: {
    title: "باقي محاولة وحدة!",
    text: "ما فيه لعبة بهذا الرمز. اسأل مدير اللعبة عنه، لأن الغلطة الجاية تقفل الدخول ربع ساعة.",
    canRetry: false,
  },
  lastKey: {
    title: "باقي محاولة وحدة!",
    text: "الرقم غلط. اسأل مدير اللعبة عنه، لأن الغلطة الجاية تقفل الدخول ربع ساعة.",
    canRetry: false,
  },
  tooMany: { title: "انقفل الدخول", text: "محاولات غلط كثيرة. جرّب بعد ربع ساعة.", canRetry: true },
  crowded: { title: "زحمة!", text: "اللعبة فيها ناس كثير، وما بقى مكان لجوال ثاني.", canRetry: true },
  oldPage: { title: "فيه نسخة أحدث", text: "حدّث الصفحة وتكمل من مكانك.", canRetry: true },
};

const REQUEST_TEXT: Record<string, string> = {
  offline: "ما فيه اتصال. تأكد من النت وجرّب مرة ثانية",
  tooMany: "محاولات كثيرة، جرّب بعد ربع ساعة",
  tooLarge: "الصورة كبيرة",
  badRequest: "فيه شي ناقص أو مكرر، راجعه وجرّب مرة ثانية",
  notOwner: "انتهى دخولك، ادخل مرة ثانية",
  wrongPin: "الرمز غلط",
  noPin: "ما انحط رمز للمدير في إعدادات الموقع (ADMIN_PIN)",
  lastSegment: "لازم تبقى فقرة وحدة على الأقل",
  noOldSite: "قاعدة الموقع القديم مو مربوطة",
  someoneJoined: "دخل لاعب، والرمز ما يتغيّر بعد ما يدخل أحد",
  oldSiteSilent: "ما قدرنا نقرأ الموقع القديم، جرّب بعد شوي",
};

export const requestText = (reason: string) => REQUEST_TEXT[reason] ?? "صار خطأ، جرّب مرة ثانية";
