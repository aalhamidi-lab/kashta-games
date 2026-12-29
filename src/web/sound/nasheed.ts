import { audio } from "#web/sound/cues.ts";
import recording from "#web/sound/nasheed.mp3";

// why: people talk over it, so it stays behind them and behind the effects.
const VOLUME = 0.7;
// why: while they play it only fills the silence, under the ticks of the last seconds.
const LOW_VOLUME = 0.22;
const RISE_SECONDS = 0.4;
// why: it sinks away under the countdown, and is gone when the first question opens.
const SINK_SECONDS = 0.7;
const SUNK_SECONDS = 3;

const DUCKED = 0.25;
const DUCK_SECONDS = 0.12;

const bed: { volume: GainNode | null } = { volume: null };

const bedIn = (context: AudioContext) => {
  if (bed.volume === null) {
    bed.volume = new GainNode(context);
    bed.volume.connect(context.destination);
  }
  return bed.volume;
};

// what: holds the nasheed down while somebody speaks over it.
export const duckNasheed = (context: AudioContext, seconds: number) => {
  const { gain } = bedIn(context);
  const now = context.currentTime;
  gain.cancelScheduledValues(now);
  gain.setTargetAtTime(DUCKED, now, DUCK_SECONDS);
  gain.setTargetAtTime(1, now + seconds, RISE_SECONDS);
};

const nasheed: { sound: Promise<AudioBuffer> | null; place: number } = { sound: null, place: 0 };

const load = async (context: AudioContext) => {
  const answer = await fetch(recording);
  if (!answer.ok) throw new Error(`the nasheed did not come: ${answer.status}`);
  return context.decodeAudioData(await answer.arrayBuffer());
};

const soundIn = async (context: AudioContext) => {
  nasheed.sound ??= load(context);
  try {
    return await nasheed.sound;
  } catch {
    // why: without a connection the game waits in silence, and the next break tries again.
    nasheed.sound = null;
    return null;
  }
};

const start = (context: AudioContext, buffer: AudioBuffer, loudness: number) => {
  const { currentTime: startedAt } = context;
  const from = nasheed.place;
  const volume = new GainNode(context, { gain: 0 });
  const player = new AudioBufferSourceNode(context, { buffer, loop: true });
  player.connect(volume).connect(bedIn(context));
  volume.gain.setTargetAtTime(loudness, startedAt, RISE_SECONDS);
  player.start(0, from);
  return () => {
    const { currentTime: stoppedAt } = context;
    nasheed.place = (from + stoppedAt - startedAt) % buffer.duration;
    volume.gain.setTargetAtTime(0, stoppedAt, SINK_SECONDS);
    player.stop(stoppedAt + SUNK_SECONDS);
  };
};

// what: plays the owner's nasheed over and over until it is told to stop. The next time goes on from there.
export const playNasheed = (isLow: boolean) => {
  const { context } = audio;
  if (context === null) return undefined;
  const playing: { isOver: boolean; stop: () => void } = { isOver: false, stop: () => undefined };
  void soundIn(context).then(buffer => {
    if (buffer !== null && !playing.isOver) playing.stop = start(context, buffer, isLow ? LOW_VOLUME : VOLUME);
  });
  return () => {
    playing.isOver = true;
    playing.stop();
  };
};
