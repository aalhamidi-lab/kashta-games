import * as v from "valibot";
import { describe, expect, it } from "vitest";

import { MAX_SHORT } from "#content/schema.ts";
import { MAX_CATEGORIES } from "#game/settings.ts";
import { ClientMessageSchema, MAX_MESSAGE } from "#protocol/messages.ts";

describe("what a phone may send", () => {
  it("has room for every category, however long the owner made their names", () => {
    const categories = Array.from({ length: MAX_CATEGORIES }, (_, place) => String(place).padEnd(MAX_SHORT, "ف"));
    const message = { type: "do", id: "m1", command: { type: "settings", patch: { categories } } };
    expect(v.parse(ClientMessageSchema, message)).toEqual(message);
    expect(JSON.stringify(message).length).toBeLessThan(MAX_MESSAGE);
  });

  it("keeps the id of a move that cannot be read, so that it can be answered", () => {
    const message = { type: "do", id: "m1", command: { type: "fly" } };
    expect(v.parse(ClientMessageSchema, message)).toEqual({ type: "do", id: "m1", command: null });
  });
});
