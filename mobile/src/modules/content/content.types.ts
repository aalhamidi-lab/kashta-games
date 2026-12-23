export type Level = 1 | 2 | 3;

export interface Question {
  category: string;
  text: string;
  answer: string;
  wrong: string[];
  reference: string;
  level: Level | null;
}

export interface Poll {
  text: string;
  options: string[];
}

export interface Word {
  hint: string;
  word: string;
}

export interface Line {
  verse: string;
  poet: string;
}

export interface Bank {
  version: number;
  questions: Question[];
  topics: string[];
  images: string[];
  stories: string[];
  wisdom: string[];
  polls: Poll[];
  words: Word[];
  lines: Line[];
}

// why: the website reads and writes the same settings JSON, so these names are the contract.
export interface Settings {
  slots: number;
  dur: number;
  rtime: number;
  src: "mix" | "img" | "txt";
  qtime: number;
  qcount: number;
  fcount: number;
  lvl: "all" | "1" | "2" | "3";
  cats: string[];
  title: string;
  sub: string;
}

export interface Content {
  bank: Bank;
  settings: Settings;
}
