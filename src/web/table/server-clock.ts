const KEPT_SAMPLES = 8;

interface Sample {
  trip: number;
  offset: number;
}

// why: phones disagree about the time by seconds, and a race is fair only when they all count from one clock.
export class ServerClock {
  private samples: Sample[] = [];
  private offset = 0;

  get isSet() {
    return this.samples.length > 0;
  }

  hear(sentAt: number, serverNow: number) {
    const now = Date.now();
    const trip = Math.max(0, now - sentAt);
    this.samples = [...this.samples, { trip, offset: serverNow + trip / 2 - now }].slice(-KEPT_SAMPLES);
    // why: the fastest answer spent the least time on the way, so its reading is the closest to the truth.
    this.offset = this.samples.reduce((best, sample) => (sample.trip < best.trip ? sample : best)).offset;
  }

  reset() {
    this.samples = [];
  }

  readonly now = () => Date.now() + this.offset;
}
