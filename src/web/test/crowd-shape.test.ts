import { expect, it } from "vitest";

import { crowdShape } from "#web/stage/closing/crowd-shape.ts";

it("gives any number of winners the width of three", () => {
  for (let count = 4; count <= 30; count++) {
    const { inRow, share } = crowdShape(count);
    expect(inRow * share).toBeLessThanOrEqual(2.41);
    expect(Math.ceil(count / inRow)).toBeLessThanOrEqual(4);
  }
});
