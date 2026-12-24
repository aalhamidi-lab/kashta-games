import type { Refusal } from "#game/index.ts";

export const REFUSAL_TEXT: Record<Refusal, string> = {
  notHost: "هذي لمدير اللعبة بس",
  notSeated: "سجّل اسمك أول",
  alreadySeated: "أنت مسجّل من قبل",
  nameEmpty: "اكتب اسمك",
  nameTaken: "الاسم عند لاعب متصل الحين. اكتب اسم ثاني أو سكّر اللعبة من جوالك الثاني",
  nameAway: "فيه لاعب بنفس الاسم",
  tableFull: "اكتمل عدد اللاعبين، تقدر تتفرج",
  unknownPerson: "هذا اللاعب مو موجود",
  faceTaken: "هذي الشخصية مأخوذة، اختر غيرها",
  noPlayers: "ما فيه لاعبين. ضف لاعبين أول",
  needsTwoPlayers: "هذي الفقرة تحتاج لاعبين اثنين على الأقل",
  nothingLeft: "ما فيه شي يناسب إعداداتك. غيّر الفئات أو المستوى",
  noSegment: "اختر فقرة أول",
  tooEarly: "لحظة، ما بدأ السؤال",
  late: "اتقفل السؤال، سبقوك",
  alreadyAnswered: "جاوبت من قبل",
  notYourTurn: "ما هو دورك",
  movedOn: "اللعبة مشت لخطوة ثانية",
  hostIsHere: "مدير اللعبة رجع",
  unreadable: "ما ضبطت. حدّث الصفحة وجرّب مرة ثانية",
};

const REQUEST_TEXT: Record<string, string> = {
  offline: "ما فيه اتصال. تأكد من النت وجرّب مرة ثانية",
  tooMany: "محاولات كثيرة، جرّب بعد ربع ساعة",
  tooLarge: "الصورة كبيرة",
  badRequest: "فيه شي ناقص أو مكرر، راجعه وجرّب مرة ثانية",
  notOwner: "انتهى دخولك، ادخل مرة ثانية",
  wrongPin: "الرمز غلط",
  noPin: "ما انحط رمز للمدير في إعدادات الموقع (ADMIN_PIN)",
  noOldSite: "قاعدة الموقع القديم مو مربوطة",
  oldSiteSilent: "ما قدرنا نقرأ الموقع القديم، جرّب بعد شوي",
};

export const requestText = (reason: string) => REQUEST_TEXT[reason] ?? "صار خطأ، جرّب مرة ثانية";
