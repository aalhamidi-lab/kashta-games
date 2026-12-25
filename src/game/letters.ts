export const LETTERS = Array.from("ابتثجحخدذرزسشصضطظعغفقكلمنهوي");

// what: the shapes of a letter that share its key, because people spell a hamza and a final ta in different ways.
export const SHAPES: ReadonlyMap<string, readonly string[]> = new Map([
  ["ا", ["أ", "إ", "آ", "ٱ", "ء"]],
  ["ه", ["ة"]],
  ["و", ["ؤ"]],
  ["ي", ["ى", "ئ"]],
]);

const KEYS = new Map([
  ...LETTERS.map(letter => [letter, letter] as const),
  ...[...SHAPES].flatMap(([key, shapes]) => shapes.map(shape => [shape, key] as const)),
]);

// what: the key that opens this letter, or null for whatever has no key, like a space or a digit.
export const keyFor = (letter: string) => KEYS.get(letter) ?? null;
