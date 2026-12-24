const MUSHAF_MARKS = /[\u0670\u06D6-\u06ED\u08F0-\u08F3\u0671]/;
const QUOTE_MARK_OR_RUN = /[﴿﴾]|[^﴿﴾]+/g;

interface TextRun {
  start: number;
  text: string;
  isMushaf: boolean;
}

// why: the mushaf font has no quote marks and the body font lacks the mushaf's own marks, so neither draws both.
const quotedRuns = (text: string): TextRun[] =>
  Array.from(text.matchAll(QUOTE_MARK_OR_RUN), ({ 0: run, index }) => ({
    start: index,
    text: run,
    isMushaf: text[index - 1] === "﴿" && text[index + run.length] === "﴾",
  }));

export const splitMushaf = (text: string, isVerse = false): TextRun[] =>
  text.includes("﴿") ? quotedRuns(text) : [{ start: 0, text, isMushaf: isVerse || MUSHAF_MARKS.test(text) }];

export const quotesVerse = (text: string) => splitMushaf(text).some(({ isMushaf }) => isMushaf);
