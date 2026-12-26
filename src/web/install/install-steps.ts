import type { IconName } from "#web/ui/icon.tsx";

type Device = "iphone" | "android" | "computer";

interface InstallStep {
  text: string;
  icon?: IconName;
}

// why: an iPad calls itself a Mac, and only the touch gives it away.
export const deviceOf = ({ userAgent, maxTouchPoints }: Pick<Navigator, "userAgent" | "maxTouchPoints">): Device => {
  if (/iPhone|iPad|iPod/.test(userAgent)) return "iphone";
  if (userAgent.includes("Macintosh") && maxTouchPoints > 1) return "iphone";
  return userAgent.includes("Android") ? "android" : "computer";
};

const CONFIRM: InstallStep = { text: "اضغط «إضافة»، وتلقاها بين تطبيقاتك." };

export const INSTALL_STEPS: Record<Device, InstallStep[]> = {
  iphone: [
    { text: "اضغط زر المشاركة في المتصفح. إذا ما شفته، تلقاه داخل النقاط الثلاث.", icon: "share" },
    { text: "انزل واختر «إضافة إلى الشاشة الرئيسية».", icon: "plus" },
    CONFIRM,
  ],
  android: [
    { text: "اضغط النقاط الثلاث في المتصفح.", icon: "more" },
    { text: "اختر «إضافة إلى الشاشة الرئيسية» أو «تثبيت التطبيق».", icon: "plus" },
    CONFIRM,
  ],
  computer: [{ text: "افتح الموقع من جوالك.", icon: "phone" }, { text: "اضغط «ضيفها لجوالك»، وتطلع لك الخطوات." }],
};

export const INSTALL_NOTES: Record<Device, string> = {
  iphone: "ما لقيت الخيار؟ افتح الموقع في سفاري. وإذا أنت في لعبة الحين، كمّلها من المتصفح وابدأ الجاية من التطبيق.",
  android: "ما لقيت الخيار؟ افتح الموقع في كروم.",
  computer: "",
};
