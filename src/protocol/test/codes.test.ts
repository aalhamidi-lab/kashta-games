import { describe, expect, it } from "vitest";

import { isCode, keyOf, newCode, tidyCode } from "#protocol/codes.ts";

describe("codes", () => {
  it("are tidied the way people type them", () => {
    expect(tidyCode(" ahly 1 ")).toBe("AHLY1");
    expect(tidyCode("ahly١٢")).toBe("AHLY12");
    expect(tidyCode("ahly۱۲")).toBe("AHLY12");
  });

  it("have four to eight letters and digits", () => {
    expect(["AHLY", "AHLY1", "12345678"].every(isCode)).toBe(true);
    expect(["ABC", "ABCDEFGH9", "أهلي١", "AB-CD", "ahly1", ""].some(isCode)).toBe(false);
  });

  it("lead to the same game when O is read as zero and I as one", () => {
    expect(keyOf("OILI0")).toBe(keyOf("01L10"));
    expect(keyOf("AHLY1")).not.toBe(keyOf("AHLY7"));
  });

  it("are made without letters that look alike, so that a chosen one never hides behind them", () => {
    const codes = Array.from({ length: 200 }, (_, place) => newCode(() => place / 200));
    expect(codes.every(code => isCode(code) && keyOf(code) === code && !/[01]/.test(code))).toBe(true);
  });
});
