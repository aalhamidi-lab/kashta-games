const COLORS = ["#ffc414", "#7cc8ff", "#ff8fb8", "#b6d936", "#ffab5e", "#b9a5ff", "#62dcc4"] as const;

// what: a word has one colour in the list and on the letters.
export const wordColor = (place: number) => COLORS[place % COLORS.length] ?? COLORS[0];
