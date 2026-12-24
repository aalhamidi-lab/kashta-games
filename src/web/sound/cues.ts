import * as v from "valibot";

import { readSaved, save } from "#web/saved.ts";
import { samplesOf, type Cue } from "#web/sound/effects.ts";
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

export const playCue = (cue: Cue) => {
  const { context } = audio;
  if (context?.state !== "running" || muted.get()) return;
  const player = new AudioBufferSourceNode(context, { buffer: soundOf(cue, context) });
  player.connect(context.destination);
  player.start();
};
