export const splitBy = (separator: RegExp, text = "") =>
  text
    .split(separator)
    .map(part => part.trim())
    .filter(Boolean);
