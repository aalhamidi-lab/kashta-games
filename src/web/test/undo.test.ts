import { expect, it } from "vitest";

import { undoText } from "#web/stage/awards.ts";

it("says whether the points that a host takes back were given or taken", () => {
  expect(undoText(9, "نورة")).toBe("تراجع عن +٩ لـنورة");
  expect(undoText(-5, "فهد")).toBe("تراجع عن –٥ لـفهد");
});
