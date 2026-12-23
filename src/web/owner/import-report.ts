import type { Imported } from "#protocol/owner.ts";
import { counted, type CountedNoun } from "#web/copy/arabic.ts";

const CHANGES: CountedNoun = { one: "تعديل واحد", two: "تعديلين", few: "تعديلات", many: "تعديل" };
const PICTURES: CountedNoun = { one: "صورة وحدة", two: "صورتين", few: "صور", many: "صورة" };

export const importReport = ({ isFound, items, skipped, images, imagesLeft }: Imported) => {
  if (!isFound) return "ما فيه شي محفوظ في الموقع القديم.";
  const moved = ["الإعدادات", items > 0 && counted(items, CHANGES), images > 0 && counted(images, PICTURES)];
  return [
    `انتقلت ${moved.filter(Boolean).join(" و")}.`,
    items === 0 && skipped.length === 0 && "والأسئلة هنا هي نفسها اللي هناك.",
    skipped.length > 0 && `وما انتقل اللي ناقص فيه شي، ضفه بنفسك: ${skipped.join("، ")}.`,
    imagesLeft > 0 && `وباقي ${counted(imagesLeft, PICTURES)} ما انتقلت، جرّب مرة ثانية.`,
  ]
    .filter(Boolean)
    .join(" ");
};
