import { activeCategories, isReligious, VERSE_CATEGORY } from "#content/categories.ts";
import type { Question } from "#content/schema.ts";
import { originsOf } from "#content/verse-origins.ts";
import { UNTIMED, type NewAsk } from "#game/asks/new-ask.ts";
import { drawFresh, shuffle, type Random } from "#game/chance.ts";
import { FAST_OPTIONS, FULL_POINTS, QUIZ_OPTIONS } from "#game/rules.ts";
import type { Award, ChoiceAsk, ChoiceKind, Context, Game, Pick } from "#game/types.ts";

// why: the wrong endings of a verse are written closest first, and the way it goes on in another surah has to be there.
const wrongOnes = ({ category, wrong }: Question, random: Random) =>
  category === VERSE_CATEGORY ? wrong : shuffle(wrong, random);

const optionsOf = (question: Question, count: number, random: Random) =>
  shuffle([question.answer, ...wrongOnes(question, random).slice(0, count - 1)], random);

// why: nobody stakes points on a verse, on the Prophet or on worship. A host who chose only these gets the others.
const worldly = (questions: Question[], chosen: string[]) => {
  const all = questions.filter(({ category }) => !isReligious(category));
  const fitting = all.filter(({ category }) => chosen.includes(category));
  return fitting.length === 0 ? all : fitting;
};

const drawQuestion = (game: Game, segment: ChoiceKind | "sure", { bank, random }: Context, grade: number | null) => {
  const { level, categories } = game.settings;
  const isVerse = segment === "verse";
  const allowed = isVerse ? [VERSE_CATEGORY] : activeCategories(bank.questions, categories);
  return drawFresh({
    items:
      segment === "sure"
        ? worldly(bank.questions, allowed)
        : bank.questions.filter(({ category }) => allowed.includes(category)),
    used: game.used.questions,
    level: level ?? grade,
    random,
  });
};

// what: a question out of the bank, with its options in an order of their own.
export const dealQuestion = (
  game: Game,
  segment: ChoiceKind | "sure",
  context: Context,
  grade: number | null = null
) => {
  const drawn = drawQuestion(game, segment, context, grade);
  if (drawn === null) return null;

  const { category, text, answer, reference } = drawn.item;
  const options = optionsOf(drawn.item, segment === "fast" ? FAST_OPTIONS : QUIZ_OPTIONS, context.random);
  return {
    used: { ...game.used, questions: drawn.used },
    question: {
      category,
      text,
      options,
      origins: originsOf(drawn.item, options),
      right: options.indexOf(answer),
      reference,
    },
  };
};

const newQuestion = (game: Game, segment: ChoiceKind, context: Context): NewAsk | null => {
  const dealt = dealQuestion(game, segment, context);
  return (
    dealt && {
      used: dealt.used,
      ask: { ...UNTIMED, ...dealt.question, kind: "choice", id: context.newId(), picks: {} },
      seconds: game.settings.answerSeconds,
    }
  );
};

const newPoll = (game: Game, { bank, random, newId }: Context): NewAsk | null => {
  const drawn = drawFresh({ items: bank.polls, used: game.used.polls, level: game.settings.level, random });
  if (drawn === null) return null;

  const { text, options } = drawn.item;
  return {
    used: { ...game.used, polls: drawn.used },
    ask: {
      ...UNTIMED,
      kind: "choice",
      id: newId(),
      category: "",
      text,
      options,
      origins: [],
      right: null,
      reference: "",
      picks: {},
    },
    seconds: game.settings.answerSeconds,
  };
};

export const newChoice = (game: Game, segment: ChoiceKind, context: Context) =>
  segment === "poll" ? newPoll(game, context) : newQuestion(game, segment, context);

interface RightPick extends Pick {
  person: string;
}

// what: everyone who picked the right option, fastest first.
export const rightPicks = ({ picks, right }: ChoiceAsk): RightPick[] =>
  Object.entries(picks)
    .map(([person, { option, at }]) => ({ person, option, at }))
    .filter(({ option }) => option === right)
    .sort((a, b) => a.at - b.at);

export const choiceAwards = (ask: ChoiceAsk, segment: ChoiceKind): Award[] => {
  const right = rightPicks(ask);
  const winners = segment === "fast" ? right.slice(0, 1) : right;
  return winners.map(({ person }) => ({ person, points: FULL_POINTS }));
};
