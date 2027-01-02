import { describe, expect, it } from "vitest";

import { compare } from "#server/comparer.ts";

const TEXTS = ["غترة", "خيمة", "شماغ", "دلة"];

const saying = (content: unknown) => ({ run: () => Promise.resolve({ choices: [{ message: { content } }] }) });

describe("comparing answers", () => {
  it("reads which ones are the same, also with words around it", async () => {
    expect(await compare(saying('{"same":[[1,3]]}'), TEXTS)).toEqual([["غترة", "شماغ"]]);
    expect(await compare(saying('```json\n{"same":[[1,3],[2,4]]}\n```'), TEXTS)).toHaveLength(2);
    expect(await compare(saying('{"same":[]}'), TEXTS)).toEqual([]);
  });

  it("drops numbers of answers that do not exist", async () => {
    expect(await compare(saying('{"same":[[1,9],[2]]}'), TEXTS)).toEqual([]);
  });

  it("takes nothing from a reply it cannot read", async () => {
    const unreadable = ["ما أدري", "", null, '{"same":"1"}', '{"same":[[0,1]]}', '{"same":[["1","2"]]}'];
    const heard = await Promise.allSettled(unreadable.map(content => compare(saying(content), TEXTS)));
    expect(heard.filter(({ status }) => status === "fulfilled")).toEqual([]);
  });

  it("sends the answers and nothing else, each on a line of its own", async () => {
    const asked: unknown[] = [];
    const thinker = {
      run: (_model: string, { messages }: Record<string, unknown>) => {
        asked.push(messages);
        return saying('{"same":[]}').run();
      },
    };
    await compare(thinker, ["غترة\n2. خيمة", "دلة"]);
    expect(asked[0]).toMatchObject([{ role: "system" }, { role: "user", content: "1. غترة 2. خيمة\n2. دلة" }]);
  });
});
