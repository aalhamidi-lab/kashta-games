import { linesOf } from "#game/asks/letter-lines.ts";

// why: families stare at these letters, and chance spells such words more often than one would think.
const RUDE = new Set(
  [
    "كس زب طز زق",
    "طيز نيك نيج خرا خره قحب قحاب شرج زبي زبر كسي كسم عير خول عرص فرج خصي بول زنا لبوه بزاز ديوث",
    "شرمو عاهر داعر دعار سكس لوطي سحاق شاذ منيو تناك مخنث خنيث بعبص قضيب ايري ايره مصي لعن ورع",
  ].flatMap(line => line.split(" "))
);

const LENGTHS = [...new Set([...RUDE].map(word => word.length))];

const plain = (letter: string) => {
  if ("أإآ".includes(letter)) return "ا";
  return letter === "ة" ? "ه" : letter;
};

// what: the cells of every rude word that can be read in the square, the way that people read.
export const rudeLines = (letters: string[], size: number) => {
  const bare = letters.map(plain);
  return LENGTHS.flatMap(length =>
    linesOf(length, size).filter(cells => RUDE.has(cells.map(cell => bare[cell] ?? "").join("")))
  );
};
