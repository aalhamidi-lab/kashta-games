import { describe, expect, test } from "bun:test";

import { roomCodeFrom, roomLink } from "@/utils/room-link";

describe("what someone types to enter a game", () => {
  test.each([
    ["the code alone", " kmz47 "],
    ["the link", roomLink("KMZ47")],
    ["the whole message a friend forwarded", `تعال العب معنا في «ملح اللمّة». رمز اللعبة: KMZ47\n${roomLink("KMZ47")}`],
  ])("%s opens the game", (_, typed) => {
    expect(roomCodeFrom(typed)).toBe("KMZ47");
  });

  test.each(["KMZ4", "KMZ474", "ملح", "https://allamma.pages.dev/"])("%s is not a code", typed => {
    expect(roomCodeFrom(typed)).toBeNull();
  });
});
