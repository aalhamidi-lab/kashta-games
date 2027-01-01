// why: a room lives for weeks, and what was played or said last week belongs to another evening.
const EVENING_MS = 10 * 3_600_000;

export const isTonight = (at: number | undefined, now: number) => at !== undefined && now < at + EVENING_MS;
