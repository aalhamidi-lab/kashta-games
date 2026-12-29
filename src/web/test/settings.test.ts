import * as v from "valibot";
import { describe, expect, it, vi } from "vitest";

import {
  DEFAULT_SETTINGS,
  SEGMENTS,
  SettingsPatchSchema,
  SettingsSchema,
  type Segment,
  type SettingsPatch,
} from "#game/index.ts";
import { settingChips } from "#web/host/setting-chips.ts";

const ALL = ["تاريخ", "جغرافيا", "رياضة"];

const press = (chosen: string[], label: string) => {
  const change = vi.fn<(patch: SettingsPatch) => void>();
  const { contests } = settingChips(
    { ...DEFAULT_SETTINGS, categories: chosen },
    { categories: ALL, removed: [] },
    change
  );
  const chips = contests.find(group => group.label === "فئات المسابقة")?.chips ?? [];
  chips.find(chip => chip.label === label)?.onPress();
  return { patch: change.mock.lastCall?.[0], on: chips.filter(({ isOn }) => isOn).map(chip => chip.label) };
};

describe("the quiz categories", () => {
  it("starts from all of them, and the first one pressed becomes the only one", () => {
    expect(press([], "تاريخ")).toEqual({ patch: { categories: ["تاريخ"] }, on: ["الكل"] });
    expect(press(["فئة محذوفة"], "تاريخ").on).toEqual(["الكل"]);
  });

  it("adds and removes, and never leaves the quiz without any", () => {
    expect(press(["تاريخ"], "رياضة")).toEqual({ patch: { categories: ["تاريخ", "رياضة"] }, on: ["تاريخ"] });
    expect(press(["تاريخ", "رياضة"], "تاريخ").patch).toEqual({ categories: ["رياضة"] });
    expect(press(["تاريخ"], "تاريخ").patch).toEqual({ categories: ["تاريخ"] });
    expect(press(["تاريخ"], "الكل").patch).toEqual({ categories: [] });
    expect(press(["تاريخ", "رياضة"], "جغرافيا").patch, "all of them, and any added later").toEqual({ categories: [] });
  });
});

describe("the nasheed", () => {
  const { hasNasheed, hasNasheedInPlay, hasNarrator, ...older } = DEFAULT_SETTINGS;

  it("is on for an owner whose settings are older than it, and stays off when only something else changes", () => {
    expect([hasNasheed, hasNasheedInPlay, hasNarrator]).toEqual([true, false, true]);
    expect(v.parse(SettingsSchema, older)).toEqual(DEFAULT_SETTINGS);
    expect(v.parse(SettingsPatchSchema, { seats: 5 })).toEqual({ seats: 5 });
  });
});

describe("the settings of a removed segment", () => {
  const labelsWith = (...inGame: Segment[]) => {
    const removed = SEGMENTS.filter(segment => !inGame.includes(segment));
    const { contests, shares } = settingChips(DEFAULT_SETTINGS, { categories: ALL, removed }, () => {});
    return { contests: contests.map(({ label }) => label), shares: shares.map(({ label }) => label) };
  };

  it("go with the last segment that they serve", () => {
    expect(labelsWith("word")).toEqual({ contests: [], shares: [] });
    expect(labelsWith("verse")).toEqual({ contests: ["وقت كل سؤال", "أسئلة المسابقة"], shares: [] });
    expect(labelsWith("kind").shares).toEqual(["وقت الكلام"]);
    expect(labelsWith("talk", "fast").shares).toEqual(["وقت الكلام", "وقت التقييم"]);
    expect(labelsWith("talk", "fast").contests).toContain("أسئلة «أسرع إجابة»");
  });

  it("stay for a poll, which borrows its time from the quiz", () => {
    expect(labelsWith("poll").contests).toEqual(["وقت كل سؤال"]);
    expect(labelsWith("poll").shares).toEqual(["وقت التقييم"]);
  });
});
