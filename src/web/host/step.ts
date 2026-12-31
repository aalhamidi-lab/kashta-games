import type { Command } from "#game/index.ts";

export interface Step {
  label: string;
  command: Command;
  isOff?: boolean;
  // why: the letters stand right above the bar, and a finger that misses one must not end the word for everybody.
  isAsked?: boolean;
  question?: string;
}

export interface Steps {
  main: Step | null;
  others?: Step[];
  stop?: Step;
}
