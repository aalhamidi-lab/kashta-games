type Wave = "noise" | "tone" | "buzz";

interface Layer {
  wave: Wave;
  at: number;
  lasts: number;
  volume: number;
  from: number;
  to?: number;
  rise?: number;
  flutter?: number;
}

const clap = (at: number, volume: number, pitch = 1250): Layer[] => [
  { wave: "noise", at, lasts: 0.012, volume, from: pitch },
  { wave: "noise", at: at + 0.011, lasts: 0.012, volume, from: pitch },
  { wave: "noise", at: at + 0.022, lasts: 0.11, volume, from: pitch * 0.9 },
];

const APPLAUSE_SECONDS = 2.6;
const CLAPS = 95;

// why: hands clap at their own pace, so each clap gets its own moment, pitch and distance. They fade out together.
const applause = (random: () => number) =>
  Array.from({ length: CLAPS }, () => {
    const at = APPLAUSE_SECONDS * random() ** 1.4;
    return clap(at, (0.25 + random() * 0.55) * (1 - at / (APPLAUSE_SECONDS + 0.3)), 850 + random() * 1300);
  }).flat();

const shake = (at: number, volume: number): Layer => ({
  wave: "noise",
  at,
  lasts: 0.085,
  volume,
  from: 6800,
  to: 8200,
  rise: 0.03,
});

const knock = (at: number, volume: number): Layer[] => [
  { wave: "noise", at, lasts: 0.02, volume, from: 1100 },
  { wave: "tone", at, lasts: 0.1, volume, from: 210, to: 120 },
];

// what: every sound of the game, made of noise and of slides. None of them is a tune, by the owner's wish.
const EFFECTS = {
  tap: () => [
    { wave: "noise", at: 0, lasts: 0.016, volume: 0.5, from: 2600 },
    { wave: "tone", at: 0, lasts: 0.05, volume: 0.6, from: 430, to: 170 },
  ],
  clock: () => [
    { wave: "noise", at: 0, lasts: 0.012, volume: 0.9, from: 4600 },
    { wave: "noise", at: 0.004, lasts: 0.035, volume: 0.5, from: 2100 },
  ],
  press: () => [
    { wave: "noise", at: 0, lasts: 0.012, volume: 0.7, from: 1900 },
    { wave: "tone", at: 0, lasts: 0.035, volume: 0.5, from: 250, to: 130 },
  ],
  open: () => [{ wave: "noise", at: 0, lasts: 0.15, volume: 0.8, from: 900, to: 3600, rise: 0.09 }],
  page: () => [
    { wave: "noise", at: 0, lasts: 0.24, volume: 0.8, from: 3800, to: 900, rise: 0.13 },
    { wave: "noise", at: 0.2, lasts: 0.05, volume: 0.6, from: 700 },
  ],
  flip: () => [
    { wave: "noise", at: 0, lasts: 0.075, volume: 0.8, from: 2600, to: 5200, rise: 0.05 },
    { wave: "noise", at: 0.085, lasts: 0.03, volume: 1, from: 1700 },
  ],
  send: () => [
    { wave: "noise", at: 0, lasts: 0.17, volume: 0.7, from: 700, to: 5200, rise: 0.12 },
    { wave: "tone", at: 0.02, lasts: 0.13, volume: 0.25, from: 260, to: 720, rise: 0.05 },
  ],
  arrive: () => [{ wave: "tone", at: 0, lasts: 0.085, volume: 0.7, from: 260, to: 920 }, shake(0.1, 0.7)],
  drop: () => [
    { wave: "noise", at: 0, lasts: 0.014, volume: 1, from: 6400 },
    { wave: "noise", at: 0.028, lasts: 0.01, volume: 0.5, from: 7400 },
  ],
  knock: () => [...knock(0, 0.85), ...knock(0.17, 1)],
  done: () => clap(0, 1, 1900),
  nudge: () => [
    { wave: "tone", at: 0, lasts: 0.09, volume: 0.8, from: 230, to: 130 },
    { wave: "tone", at: 0.11, lasts: 0.12, volume: 0.8, from: 200, to: 95 },
  ],
  pop: () => [{ wave: "tone", at: 0, lasts: 0.085, volume: 0.7, from: 260, to: 920 }],
  burst: () => [
    { wave: "noise", at: 0, lasts: 0.03, volume: 1, from: 3400, to: 1500, rise: 0.001 },
    { wave: "noise", at: 0.004, lasts: 0.09, volume: 0.8, from: 900, to: 380 },
    { wave: "tone", at: 0, lasts: 0.07, volume: 0.5, from: 520, to: 110 },
  ],
  whack: () => [
    { wave: "noise", at: 0, lasts: 0.022, volume: 0.9, from: 1900, to: 800, rise: 0.001 },
    { wave: "tone", at: 0, lasts: 0.12, volume: 0.9, from: 340, to: 90 },
    { wave: "noise", at: 0.018, lasts: 0.06, volume: 0.35, from: 3300, to: 2300 },
  ],
  sign: () => [
    { wave: "noise", at: 0, lasts: 0.2, volume: 0.8, from: 700, to: 4300, rise: 0.15 },
    { wave: "tone", at: 0.16, lasts: 0.07, volume: 0.6, from: 260, to: 760 },
  ],
  go: () => [
    { wave: "noise", at: 0, lasts: 0.36, volume: 0.8, from: 420, to: 3800, rise: 0.26 },
    { wave: "tone", at: 0.31, lasts: 0.09, volume: 0.7, from: 240, to: 900 },
  ],
  right: () => [
    { wave: "tone", at: 0, lasts: 0.1, volume: 0.55, from: 280, to: 1100 },
    ...clap(0.12, 0.9),
    ...clap(0.27, 1, 1400),
  ],
  wrong: () => [
    { wave: "buzz", at: 0, lasts: 0.42, volume: 0.5, from: 112, to: 98, rise: 0.01 },
    { wave: "noise", at: 0, lasts: 0.05, volume: 0.4, from: 300 },
  ],
  shaker: () => [shake(0, 0.75), shake(0.15, 0.9), shake(0.3, 1)],
  whistle: () => [
    { wave: "tone", at: 0, lasts: 0.17, volume: 0.6, from: 2700, rise: 0.02, flutter: 34 },
    { wave: "tone", at: 0.24, lasts: 0.55, volume: 0.7, from: 2700, rise: 0.02, flutter: 34 },
    { wave: "noise", at: 0.24, lasts: 0.5, volume: 0.3, from: 3000, rise: 0.02 },
  ],
  toss: () => [
    { wave: "noise", at: 0, lasts: 0.2, volume: 0.7, from: 500, to: 3000, rise: 0.11 },
    { wave: "tone", at: 0.17, lasts: 0.09, volume: 0.8, from: 190, to: 90 },
  ],
  hot: () => [
    { wave: "noise", at: 0, lasts: 0.1, volume: 0.5, from: 700, to: 3200, rise: 0.06 },
    { wave: "buzz", at: 0.08, lasts: 0.09, volume: 0.7, from: 420, to: 560 },
    { wave: "buzz", at: 0.21, lasts: 0.13, volume: 0.8, from: 460, to: 640 },
  ],
  fuse: () => [
    { wave: "tone", at: 0, lasts: 0.09, volume: 1, from: 92, to: 58 },
    { wave: "noise", at: 0.01, lasts: 0.05, volume: 0.25, from: 5200 },
  ],
  heart: () => [
    { wave: "tone", at: 0, lasts: 0.13, volume: 1, from: 118, to: 62 },
    { wave: "tone", at: 0, lasts: 0.07, volume: 0.45, from: 230, to: 140 },
    { wave: "tone", at: 0.2, lasts: 0.15, volume: 0.75, from: 100, to: 52 },
    { wave: "tone", at: 0.2, lasts: 0.07, volume: 0.3, from: 200, to: 120 },
  ],
  boom: random => [
    { wave: "noise", at: 0, lasts: 0.05, volume: 1, from: 2600, to: 900, rise: 0.001 },
    { wave: "tone", at: 0, lasts: 0.75, volume: 1, from: 150, to: 34 },
    { wave: "noise", at: 0.01, lasts: 1.3, volume: 0.95, from: 620, to: 90 },
    ...Array.from({ length: 14 }, (): Layer => {
      const at = 0.25 + random() * 0.9;
      return { wave: "noise", at, lasts: 0.03, volume: 0.35 * (1.3 - at), from: 1200 + random() * 2600 };
    }),
  ],
  drum: random => [
    ...Array.from({ length: 46 }, (_, beat) => ({
      ...({ wave: "noise", at: beat * 0.042, lasts: 0.05 } as const),
      volume: 0.12 + beat * 0.0155,
      from: 300 + random() * 90,
    })),
    ...knock(1.98, 1.2),
    { wave: "noise", at: 1.98, lasts: 0.5, volume: 0.7, from: 5200, to: 3000 },
  ],
  win: random => [{ wave: "tone", at: 0, lasts: 0.12, volume: 0.6, from: 260, to: 1200 }, ...applause(random)],
} as const satisfies Record<string, (random: () => number) => Layer[]>;

export type Cue = keyof typeof EFFECTS;

// why: what is heard at every press has to stay far behind what is heard once in a question.
const SOFTER: Partial<Record<Cue, number>> = {
  press: 0.3,
  open: 0.35,
  page: 0.5,
  flip: 0.5,
  send: 0.5,
  arrive: 0.75,
  drop: 0.35,
  knock: 0.9,
  done: 0.45,
  nudge: 0.6,
  toss: 0.7,
  fuse: 0.55,
  heart: 0.8,
};

export const loudnessOf = (cue: Cue) => SOFTER[cue] ?? 1;

export const CUES = Object.keys(EFFECTS);

const FLUTTER_DEPTH = 0.05;
const NARROW = 0.55;
const PEAK = 0.62;
const PRESS = 2;

const waveAt = (wave: Wave, turns: number, noise: number) => {
  if (wave === "noise") return noise;
  const swing = Math.sin(2 * Math.PI * turns);
  return wave === "tone" ? swing : Math.tanh(4 * swing) * 0.8;
};

// what: adds one layer to the sound. Its pitch slides, it swells for as long as it rises, and then it dies away.
const addLayer = (samples: Float32Array, rate: number, layer: Layer, random: () => number) => {
  const { wave, at, lasts, volume, from, to = from, rise = 0.002, flutter = 0 } = layer;
  const first = Math.floor(at * rate);
  const length = Math.floor(lasts * rate);
  const heard = { turns: 0, low: 0, band: 0 };
  for (let step = 0; step < length; step += 1) {
    const time = step / rate;
    const pitch = from * (to / from) ** (time / lasts) * (1 + FLUTTER_DEPTH * Math.sin(2 * Math.PI * flutter * time));
    heard.turns += pitch / rate;
    const raw = waveAt(wave, heard.turns, random() * 2 - 1);
    // why: noise becomes a clap, a shake or a tick by keeping only the part of it around its pitch.
    const width = 2 * Math.sin((Math.PI * Math.min(pitch, rate / 6)) / rate);
    heard.low += width * heard.band;
    heard.band += width * (raw - heard.low - NARROW * heard.band);
    const loudness = time < rise ? time / rise : ((lasts - time) / (lasts - rise)) ** 2;
    const place = first + step;
    samples[place] = (samples[place] ?? 0) + (wave === "noise" ? heard.band : raw) * loudness * volume;
  }
};

export const samplesOf = (cue: Cue, rate: number, random: () => number) => {
  const layers: Layer[] = EFFECTS[cue](random);
  const seconds = Math.max(...layers.map(({ at, lasts }) => at + lasts));
  const samples = new Float32Array(Math.ceil(seconds * rate) + 1);
  for (const layer of layers) addLayer(samples, rate, layer, random);
  const loudest = samples.reduce((most, sample) => Math.max(most, Math.abs(sample)), 0);
  // why: a phone's speaker is weak, so the quiet part of a sound is lifted nearer to its loudest moment.
  return samples.map(sample => (Math.tanh((sample / loudest) * PRESS) / Math.tanh(PRESS)) * PEAK);
};
