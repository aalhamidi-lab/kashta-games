import { CategoryPicker } from "@/components/manage-screen/category-picker";
import { SettingPicker } from "@/components/manage-screen/setting-picker";
import { Card } from "@/components/ui/card";
import { Text } from "@/components/ui/text";
import { useRoom } from "@/hooks/use-room";
import type { Settings } from "@/modules/content";
import { arabicNumber } from "@/utils/arabic-number";

const TALK_TIMES = [
  { value: 30, label: "٣٠ ثانية" },
  { value: 60, label: "دقيقة" },
  { value: 90, label: "دقيقة ونص" },
];
const ROOM_RATING_TIMES = [
  { value: 10, label: "١٠ ثواني" },
  { value: 15, label: "١٥ ثانية" },
  { value: 20, label: "٢٠ ثانية" },
];
const SOLO_RATING_TIMES = [
  { value: 15, label: "١٥ ثانية" },
  { value: 30, label: "٣٠ ثانية" },
  { value: 60, label: "دقيقة" },
];
const QUESTION_TIMES = [
  { value: 20, label: "٢٠ ثانية" },
  { value: 30, label: "٣٠ ثانية" },
  { value: 45, label: "٤٥ ثانية" },
];
const COUNTS = [5, 10, 15, 20].map(value => ({ value, label: arabicNumber(value) }));
const SOURCES: { value: Settings["src"]; label: string }[] = [
  { value: "mix", label: "صور ومواضيع" },
  { value: "img", label: "الصور فقط" },
  { value: "txt", label: "المواضيع فقط" },
];
const LEVELS: { value: Settings["lvl"]; label: string }[] = [
  { value: "all", label: "الكل" },
  { value: "1", label: "سهل" },
  { value: "2", label: "متوسط" },
  { value: "3", label: "صعب" },
];

export function SegmentSettingsCard() {
  const { isSolo } = useRoom();

  return (
    <Card>
      <Card.Title>إعدادات الفقرات</Card.Title>
      <Text variant="caption" tone="muted">
        أي اختيار هنا ينحفظ على طول، ويمشي على لعبتك من الفقرة الجاية.
      </Text>
      <SettingPicker field="dur" title="السوالف: مدة الكلام" options={TALK_TIMES} />
      <SettingPicker
        field="rtime"
        title="السوالف: وقت التقييم"
        options={isSolo ? SOLO_RATING_TIMES : ROOM_RATING_TIMES}
      />
      {isSolo ? null : <SettingPicker field="src" title="من وين نسحب؟" options={SOURCES} />}
      <SettingPicker field="qtime" title="وقت كل سؤال" options={QUESTION_TIMES} />
      <SettingPicker field="qcount" title="عدد أسئلة المسابقة" options={COUNTS} />
      <SettingPicker field="fcount" title="عدد أسئلة أسرع إجابة" options={COUNTS} />
      <SettingPicker field="lvl" title="صعوبة الأسئلة" options={LEVELS} />
      <Text variant="caption" tone="muted">
        إذا ما كفّت الأسئلة بالصعوبة المختارة، تكمل اللعبة بأسئلة من باقي المستويات.
      </Text>
      <CategoryPicker />
    </Card>
  );
}
