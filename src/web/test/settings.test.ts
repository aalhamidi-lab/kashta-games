import { describe, expect, it, vi } from "vitest";

import { DEFAULT_SETTINGS, type SettingsPatch } from "#game/index.ts";
import { settingChips } from "#web/host/setting-chips.ts";

const ALL = ["تاريخ", "جغرافيا", "رياضة"];

const press = (chosen: string[], label: string) => {
  const change = vi.fn<(patch: SettingsPatch) => void>();
  const { contests } = settingChips({ ...DEFAULT_SETTINGS, categories: chosen }, ALL, change);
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
