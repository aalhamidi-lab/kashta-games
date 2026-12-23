import { Card } from "@/components/ui/card";
import { Steps } from "@/components/ui/steps";
import { Text } from "@/components/ui/text";
import { SEGMENT_NAME, SEGMENTS } from "@/utils/segment-copy";

const STEPS = [
  "واحد منكم يضغط «ابدأ لعبة جديدة» ويصير هو مدير اللعبة.",
  "المدير يرسل رابط اللعبة للربع، وكل واحد يفتحه من جواله ويسجّل اسمه.",
  "المدير يختار الفقرة ويضغط «ابدأ»، والأسئلة والمواضيع تطلع للكل على جوالاتهم.",
  "النقاط تنحسب تلقائي وتطلع للكل أول بأول، والأعلى نقاط هو الفايز.",
];

const segmentNames = SEGMENTS.filter(segment => segment !== "idle")
  .map(segment => SEGMENT_NAME[segment])
  .join("، ");

export function HowToCard() {
  return (
    <Card>
      <Card.Title>كيف تلعبون؟</Card.Title>
      <Steps steps={STEPS} />
      <Text variant="caption" tone="muted">{`الفقرات: ${segmentNames}.`}</Text>
    </Card>
  );
}
