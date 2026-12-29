import { audio, muted } from "#web/sound/cues.ts";
import { SCRIPT, type Moment } from "#web/sound/narrator-script.ts";
import { duckNasheed } from "#web/sound/nasheed.ts";

const FILES: Record<string, string> = import.meta.glob("./voice/*.mp3", {
  eager: true,
  query: "?url",
  import: "default",
});

export const hasVoices = Object.keys(FILES).length > 0;

const filesFor = (moment: Moment) => SCRIPT[moment].flatMap((_, at) => FILES[`./voice/${moment}-${at + 1}.mp3`] ?? []);

const kept = new Map<string, Promise<AudioBuffer | null>>();

const load = async (context: AudioContext, file: string) => {
  try {
    const answer = await fetch(file);
    return answer.ok ? await context.decodeAudioData(await answer.arrayBuffer()) : null;
  } catch {
    return null;
  }
};

const voiceIn = (context: AudioContext, file: string) => {
  const known = kept.get(file) ?? load(context, file);
  kept.set(file, known);
  // why: a line that did not come is tried again the next time, and this time is silent.
  void known.then(voice => voice === null && kept.delete(file));
  return known;
};

const said = new Map<Moment, number>();
const speaking: { player: AudioBufferSourceNode | null } = { player: null };

export const hush = () => {
  speaking.player?.stop();
  speaking.player = null;
};

// why: the same words twice in a row sound like a machine, so the lines of a moment take turns.
const nextFile = (moment: Moment) => {
  const files = filesFor(moment);
  const turn = said.get(moment) ?? 0;
  said.set(moment, turn + 1);
  return files[turn % files.length];
};

// what: says one line after the wait, unless it is taken back before it began.
export const say = (moment: Moment, wait: number) => {
  const { context } = audio;
  const file = nextFile(moment);
  if (context === null || file === undefined) return undefined;
  const voice = voiceIn(context, file);
  const start = (buffer: AudioBuffer | null) => {
    if (buffer === null || context.state !== "running" || muted.get()) return;
    hush();
    const player = new AudioBufferSourceNode(context, { buffer });
    player.connect(context.destination);
    player.start();
    speaking.player = player;
    duckNasheed(context, buffer.duration);
  };
  const line = { isTakenBack: false };
  const timer = window.setTimeout(() => {
    void voice.then(buffer => (line.isTakenBack ? undefined : start(buffer)));
  }, wait);
  return () => {
    line.isTakenBack = true;
    window.clearTimeout(timer);
  };
};
