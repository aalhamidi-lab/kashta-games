// why: some of these are also names or plain words when they stand inside another, so only whole words count.
const RUDE = new Set(
  [
    "كس كسم كسي زب زبي زبر طيز طيزي تيز نيك نيج انيك نايك منيوك منيك ينيك خرا خره خري شخ شخه",
    "قحبه قحاب قحب شرموطه شرموط شرمطه عاهره عاهر داعر دعاره سكس لوطي سحاق مخنث خنيث خنيثه قضيب خصي",
    "زق زقك زقه زقي عير ايري كسمك طيزك زبك بعبوص مص مصه جلق فسوه فسا fuck fucking fucker shit bitch sex porn dick ass asshole",
    "لبوه بزاز ديوث عرص معرص ضراط ضرطه ظرطه نهود زنا زاني زانيه",
  ].flatMap(line => line.split(" "))
);

const PREFIXES = ["", "ال", "يا", "و", "ب", "وال", "بال"];

// why: with its first letter taken for a prefix, a camel would be a rude word.
const INNOCENT = new Set(["بعير"]);

const plain = (word: string) => word.replaceAll(/[\u064B-\u065F\u0670\u0640]/g, "").replaceAll(/[أإآ]/g, "ا");

const isRude = (word: string) => {
  const bare = plain(word).toLowerCase().replace(/ة$/, "ه");
  return !INNOCENT.has(bare) && PREFIXES.some(prefix => bare.startsWith(prefix) && RUDE.has(bare.slice(prefix.length)));
};

// what: catches the plainest rude words as they are typed. Whatever gets past it, the host can take away.
export const hasRudeWord = (text: string) => {
  const words = text.split(/[^\p{L}\p{M}]+/u).filter(Boolean);
  const isSpelled = words.every(word => plain(word).length === 1);
  return words.some(isRude) || (isSpelled && isRude(words.join("")));
};
