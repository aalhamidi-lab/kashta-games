import type { Deck } from "#content/edits.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { DECK_FORMS, type Draft } from "#web/owner/decks.ts";
import { readForm, type FormIssue } from "#web/owner/edits-from.ts";

const UNKNOWN = "فيه خانة تحتاج مراجعة";
const MOST_QUOTED = 24;

export const quote = (text: string) => `«${text.length > MOST_QUOTED ? `${text.slice(0, MOST_QUOTED)}…` : text}»`;

// what: the first of the texts that have to differ, and stands there twice.
const repeatedIn = ({ answer, right, options, wrong, words }: Record<string, unknown>) =>
  [answer, right, options, wrong, words]
    .flat()
    .filter(text => typeof text === "string")
    .map(text => text.trim())
    .find((text, place, all) => all.indexOf(text) !== place);

const lengthFault = ({ type, input }: FormIssue, limit: string, label: string) => {
  if (typeof input === "string") return `${quote(input)} طويلة، وأكثرها ${limit} حرف`;
  return type === "min_length" ? `${quote(label)} أقل من ${limit} كلمات` : `${quote(label)} أكثر من ${limit} كلمة`;
};

// what: says what keeps a form from being saved, and where, so that the owner does not have to search for it.
export const faultIn = (deck: Deck, draft: Draft) => {
  const { fields, item } = DECK_FORMS[deck];
  const empty = fields.find(({ name, isOptional = false }) => !isOptional && (draft[name] ?? "").trim() === "");
  if (empty !== undefined) return `خانة «${empty.label}» فاضية`;

  const [issue] = readForm(deck, draft, null).flatMap(({ issues = [] }) => issues);
  const repeated = repeatedIn(item(draft));
  if (issue?.message === "repeatedOption" && repeated !== undefined) return `${quote(repeated)} مكررة، خلّها مرة وحدة`;
  if (issue?.message === "notOneWord")
    return `${quote(String(issue.input))}: كل كلمة من ٣ إلى ٧ حروف، بدون مسافات ولا تشكيل`;
  if (issue?.message === "tooManyWords") return "البيت طويل على اللي يرتّبه، اختر أقصر منه";
  if (issue === undefined || !("requirement" in issue) || typeof issue.requirement !== "number") return UNKNOWN;

  const place = issue.path?.at(-1)?.key;
  const label = fields.find(({ name }) => name === place)?.label ?? "";
  return lengthFault(issue, arabicNumber(issue.requirement), label);
};
