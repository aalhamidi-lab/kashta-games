import { ShareRoomButton } from "@/components/room/share-room-button";
import { Card } from "@/components/ui/card";
import { Steps } from "@/components/ui/steps";
import { useRoom } from "@/hooks/use-room";

const ROOM_STEPS = [
  "أرسل رابط اللعبة لربعك. يفتحونه من التطبيق أو من الموقع، ويسجّلون أسماءهم.",
  "تشوفهم تحت في «النقاط». واللي ما معه جوال، أضفه من «الإدارة».",
  "اختر فقرة، وتطلع لك طريقتها، ثم اضغط «ابدأ».",
  "النقاط تنحسب تلقائي. ولو تبي تعطي أحد نقاط يدوي، مثلاً جاوب بصوته، تلقاها في «الإدارة».",
  "خلّ التطبيق مفتوح طول اللعب، لأن جوالك هو اللي يدير اللعبة. وفي الأخير احفظ النتائج كصورة من «الإدارة».",
];

const SOLO_STEPS = [
  "أضف أسماء اللاعبين من «الإدارة».",
  "اختر فقرة واضغط «ابدأ»، واعرض الجوال للكل.",
  "الجواب ينكشف إذا خلص الوقت، أو إذا ضغطت «اكشف الآن».",
  "عط النقاط بيدك: اضغط اسم اللي جاوب صح.",
];

export function HostGuide() {
  const { isSolo } = useRoom();

  return (
    <Card>
      <Card.Title>كيف تدير اللعبة؟</Card.Title>
      <Steps steps={isSolo ? SOLO_STEPS : ROOM_STEPS} />
      {isSolo ? null : <ShareRoomButton variant="primary" />}
    </Card>
  );
}
