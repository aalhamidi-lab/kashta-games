import { describe, expect, it } from "vitest";

import { CUES, samplesOf, type Cue } from "#web/sound/effects.ts";

const RATE = 22_050;

const randomFrom = (seed: number) => {
  const state = { value: seed };
  return () => {
    state.value = (state.value * 48_271) % 2_147_483_647;
    return state.value / 2_147_483_647;
  };
};

const LONGEST: Partial<Record<Cue, number>> = { win: 3, boom: 1.5, drum: 2.6 };

describe("the sounds of the game", () => {
  it.each(CUES as Cue[])("%s is short, loud enough to hear and never harsh", cue => {
    const samples = samplesOf(cue, RATE, randomFrom(7));
    expect(samples.length / RATE).toBeGreaterThan(0.02);
    expect(samples.length / RATE).toBeLessThan(LONGEST[cue] ?? 1);
    const loudest = samples.reduce((most, sample) => Math.max(most, Math.abs(sample)), 0);
    expect(loudest).toBeGreaterThan(0.5);
    expect(loudest).toBeLessThan(0.7);
  });

  it.each(CUES as Cue[])("%s starts and ends in silence, so that the speaker does not click", cue => {
    const samples = samplesOf(cue, RATE, randomFrom(11));
    expect(Math.abs(samples[0] ?? 1)).toBeLessThan(0.05);
    expect(Math.abs(samples.at(-1) ?? 1)).toBeLessThan(0.05);
  });
});
