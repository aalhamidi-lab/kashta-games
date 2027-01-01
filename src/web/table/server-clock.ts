const KEPT_SAMPLES = 8;
const SLACK_MS = 250;
const JUMP_MS = 1000;
const ASK_EVERY_MS = 60_000;
// why: a television may fall asleep with its clock, and nothing on the page tells of it.
const SCREEN_ASKS_EVERY_MS = 15_000;

interface Sample {
  trip: number;
  offset: number;
}

// why: a television sets its own clock again whenever it likes, and only this one keeps its pace while the page is open.
export const steadyNow = () => performance.now();

const wallAhead = () => Date.now() - steadyNow();

// why: an answer can be wrong by half its trip at most, so readings further apart than that are of a clock that moved.
const agree = (one: Sample, other: Sample) =>
  Math.abs(one.offset - other.offset) <= (one.trip + other.trip) / 2 + SLACK_MS;

// why: phones disagree about the time by seconds, and a race is fair only when they all count from one clock.
export class ServerClock {
  private samples: Sample[] = [];
  private offset = wallAhead();
  private ahead = wallAhead();
  private askedAt = 0;
  private moment = "";
  private readonly every: number;

  constructor(isScreen = false) {
    this.every = isScreen ? SCREEN_ASKS_EVERY_MS : ASK_EVERY_MS;
  }

  get isDue() {
    return steadyNow() - this.askedAt > this.every;
  }

  ask() {
    this.askedAt = steadyNow();
    return this.askedAt;
  }

  isNew(moment: string) {
    const isAnother = moment !== this.moment;
    this.moment = moment;
    return isAnother;
  }

  get isSet() {
    return this.samples.length > 0;
  }

  // what: whether the device set its clock again, or slept, since the last connection.
  get hasJumped() {
    return Math.abs(wallAhead() - this.ahead) > JUMP_MS;
  }

  hear(sentAt: number, serverNow: number) {
    const now = steadyNow();
    const trip = Math.max(0, now - sentAt);
    const latest = { trip, offset: serverNow + trip / 2 - now };
    this.samples = [...this.samples.filter(sample => agree(sample, latest)), latest].slice(-KEPT_SAMPLES);
    // why: the fastest answer spent the least time on the way, so its reading is the closest to the truth.
    this.offset = this.samples.reduce((best, sample) => (sample.trip < best.trip ? sample : best)).offset;
  }

  reset() {
    this.samples = [];
    this.ahead = wallAhead();
  }

  readonly now = () => steadyNow() + this.offset;
}
