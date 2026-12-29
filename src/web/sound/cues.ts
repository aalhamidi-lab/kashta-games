import * as v from "valibot";

import { readSaved, save } from "#web/saved.ts";
import { loudnessOf, samplesOf, type Cue } from "#web/sound/effects.ts";
import { Store } from "#web/table/store.ts";

export const muted = new Store(readSaved("muted", v.boolean()) ?? false);

export const toggleSound = () => {
  muted.set(!muted.get());
  save("muted", muted.get());
};

export const audio: { context: AudioContext | null } = { context: null };
export const isTouched = new Store(false);

// why: phones keep a page silent until the first touch, so the sound is opened by that touch.
export const openSoundOnFirstTouch = () => {
  const open = () => {
    audio.context ??= new AudioContext();
    if (audio.context.state !== "running") void audio.context.resume();
    if (!isTouched.get()) isTouched.set(true);
  };
  document.addEventListener("pointerup", open);
  document.addEventListener("keydown", open);
};

const made = new Map<Cue, AudioBuffer>();

const soundOf = (cue: Cue, context: AudioContext) => {
  const known = made.get(cue);
  if (known !== undefined) return known;
  const samples = samplesOf(cue, context.sampleRate, Math.random);
  const buffer = new AudioBuffer({ length: samples.length, sampleRate: context.sampleRate });
  buffer.copyToChannel(samples, 0);
  made.set(cue, buffer);
  return buffer;
};

const count = { cues: 0 };

export const playCue = (cue: Cue) => {
  count.cues += 1;
  const { context } = audio;
  if (context?.state !== "running" || muted.get()) return;
  const player = new AudioBufferSourceNode(context, { buffer: soundOf(cue, context) });
  player.connect(new GainNode(context, { gain: loudnessOf(cue) })).connect(context.destination);
  player.start();
};

const PRESSED = 'button, summary, a[href], select, input[type="checkbox"], input[type="radio"]';

// why: whatever has a sound of its own plays it within the same press, and only a silent press gets the common one.
export const soundPresses = () => {
  document.addEventListener(
    "click",
    ({ target }) => {
      const pressed = target instanceof Element ? target.closest(PRESSED) : null;
      if (pressed === null || pressed.closest('[data-quiet], [aria-disabled="true"]') !== null) return;
      const before = count.cues;
      window.setTimeout(() => {
        if (count.cues === before) playCue("press");
      });
    },
    { capture: true }
  );
};
