import * as v from "valibot";

import { readSaved, save } from "#web/saved.ts";
import { Store } from "#web/table/store.ts";

type Note = readonly [hertz: number, startsAt: number, lasts: number];

interface Sound {
  wave: OscillatorType;
  volume: number;
  notes: readonly Note[];
}

const SOUNDS = {
  tick: { wave: "triangle", volume: 0.12, notes: [[880, 0, 0.06]] },
  go: {
    wave: "square",
    volume: 0.07,
    notes: [
      [523, 0, 0.09],
      [784, 0.1, 0.18],
    ],
  },
  right: {
    wave: "triangle",
    volume: 0.24,
    notes: [
      [659, 0, 0.1],
      [784, 0.09, 0.1],
      [1047, 0.18, 0.28],
    ],
  },
  wrong: {
    wave: "sawtooth",
    volume: 0.08,
    notes: [
      [196, 0, 0.16],
      [147, 0.17, 0.3],
    ],
  },
  bell: {
    wave: "sine",
    volume: 0.26,
    notes: [
      [988, 0, 0.5],
      [1319, 0.04, 0.6],
    ],
  },
  win: {
    wave: "triangle",
    volume: 0.24,
    notes: [
      [523, 0, 0.12],
      [659, 0.12, 0.12],
      [784, 0.24, 0.12],
      [1047, 0.36, 0.4],
      [784, 0.52, 0.12],
      [1047, 0.64, 0.5],
    ],
  },
} as const satisfies Record<string, Sound>;

export type Cue = keyof typeof SOUNDS;

export const muted = new Store(readSaved("muted", v.boolean()) ?? false);

export const toggleSound = () => {
  muted.set(!muted.get());
  save("muted", muted.get());
};

const audio: { context: AudioContext | null } = { context: null };

// why: phones keep a page silent until the first touch, so the sound is opened by that touch.
export const openSoundOnFirstTouch = () => {
  const open = () => {
    audio.context ??= new AudioContext();
    if (audio.context.state !== "running") void audio.context.resume();
  };
  document.addEventListener("pointerup", open);
  document.addEventListener("keydown", open);
};

export const playCue = (cue: Cue) => {
  const { context } = audio;
  if (context?.state !== "running" || muted.get()) return;

  const { wave, volume, notes } = SOUNDS[cue];
  for (const [hertz, startsAt, lasts] of notes) {
    const from = context.currentTime + startsAt;
    const tone = new OscillatorNode(context, { type: wave, frequency: hertz });
    const loudness = new GainNode(context, { gain: 0 });
    loudness.gain.setValueAtTime(0.0001, from);
    loudness.gain.exponentialRampToValueAtTime(volume, from + 0.015);
    loudness.gain.exponentialRampToValueAtTime(0.0001, from + lasts);
    tone.connect(loudness).connect(context.destination);
    tone.start(from);
    tone.stop(from + lasts + 0.05);
  }
};
