import type { ClockReading } from "@/api/room";

export interface Clock {
  now: () => number;
  sync: (reading: ClockReading) => void;
}

// why: phones count down on the server's clock, and a slow reply measures it badly, so it only corrects a wrong one.
export const createClock = (): Clock => {
  let offset = 0;
  let bestRoundTrip = Infinity;

  return {
    now: () => Date.now() + offset,
    sync: reading => {
      const agrees = Math.abs(reading.offset - offset) <= reading.roundTrip / 2;
      if (agrees && reading.roundTrip >= bestRoundTrip) return;

      offset = reading.offset;
      bestRoundTrip = reading.roundTrip;
    },
  };
};
