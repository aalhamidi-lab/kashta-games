import { describe, expect, it } from "vitest";

import type { Review } from "#protocol/review.ts";

import { newPhone, setLiveTable } from "./phone.ts";
import type { Phone } from "./pretend-phone.ts";

const REVIEW: Review = {
  id: "review1",
  evening: "evening1",
  release: "٢٫٠٤",
  score: 7,
  best: "quiz",
  least: "balloons",
  played: ["quiz", "balloons"],
  isHost: true,
  trouble: "points",
  remark: "",
};

const give = async (phone: Phone, review: unknown) => (await phone.call("POST", "reviews", review)).status;

describe("what people say about the game", () => {
  it("refuses what is not a review", async () => {
    const phone = await newPhone();
    const wrong = [
      { ...REVIEW, score: 11 },
      { ...REVIEW, best: "idle" },
      { ...REVIEW, id: "" },
      { ...REVIEW, release: "<b>" },
      { ...REVIEW, remark: "ا".repeat(301) },
      "nothing",
    ];
    expect(await Promise.all(wrong.map(async review => give(phone, review)))).toEqual([400, 400, 400, 400, 400, 400]);
  });

  it("takes a review from a page that was open before the last questions came", async () => {
    const { least: _least, release: _release, ...older } = REVIEW;
    expect(await give(await newPhone(), { ...older, id: "older1" })).toBe(200);
  });

  it("stops a phone that keeps sending", async () => {
    const phone = await newPhone();
    const statuses = await Promise.all(
      Array.from({ length: 45 }, async (_, no) => give(phone, { ...REVIEW, id: `busy${no}` }))
    );
    expect(statuses.filter(status => status === 429)).toHaveLength(5);
  });

  it("closes the evening on every phone, and shows the average when the last one has rated", async () => {
    const { host, players } = await setLiveTable("أ", "ب");
    const [first, second] = players;
    await host.send({ type: "segment", segment: "closing" });
    const closingOn = (phone: Phone | undefined) => {
      const stage = phone?.view?.stage;
      return stage?.kind === "closing" ? stage : null;
    };
    await first?.until(() => closingOn(first) !== null);
    const evening = closingOn(first)?.id ?? "";
    await first?.send({ type: "review", evening, score: 9, best: null });
    await second?.until(() => closingOn(second)?.rated.length === 1);
    expect(closingOn(second)?.average).toBeNull();
    await second?.send({ type: "review", evening, score: 6, best: null });
    await host.until(() => closingOn(host)?.average === 7.5);
  });
});
