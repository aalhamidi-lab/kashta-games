import { expect, it } from "vitest";

import { importReport } from "#web/owner/import-report.ts";

const nothing = { isFound: true, items: 0, skipped: [], images: 0, imagesLeft: 0 };

it("tells the owner what came over from the old site", () => {
  expect(importReport({ ...nothing, isFound: false })).toBe("ما فيه شي محفوظ في الموقع القديم.");
  expect(importReport(nothing)).toBe("انتقلت الإعدادات. والأسئلة هنا هي نفسها اللي هناك.");
  expect(importReport({ ...nothing, items: 3, images: 2 })).toBe("انتقلت الإعدادات و٣ تعديلات وصورتين.");
  expect(importReport({ ...nothing, skipped: ["سؤال ناقص"], imagesLeft: 1 })).toBe(
    "انتقلت الإعدادات. وما انتقل اللي ناقص فيه شي، ضفه بنفسك: سؤال ناقص. وباقي صورة وحدة ما انتقلت، جرّب مرة ثانية."
  );
});
