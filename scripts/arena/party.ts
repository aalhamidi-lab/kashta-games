import type {
  BluffView,
  BombView,
  Command,
  FunnyView,
  GameView,
  OutsiderView,
  TabooView,
  TaleView,
} from "#game/index.ts";
import type { PartyView } from "#web/table/party-view.ts";

export interface Move {
  after: number;
  command: (now: number) => Command;
}

export const between = (least: number, most: number) => least + Math.random() * (most - least);
export const oneOf = (count: number) => Math.floor(Math.random() * count);

export const partyKey = (stage: PartyView) => {
  switch (stage.kind) {
    case "outsider":
      return `${stage.id}-${stage.step}-${stage.pair}`;
    case "taboo":
      return `${stage.id}-${stage.step}-${stage.no}-${stage.card?.id ?? ""}`;
    case "bomb":
      return `${stage.id}-${stage.step}-${stage.turn}`;
    case "funny":
    case "tale":
      return `${stage.id}-${stage.step}-${stage.no}`;
    case "bluff":
      return `${stage.id}-${stage.step}-${stage.no}-${stage.text}`;
  }
};

// what: plays for its own person alone, reads its card, answers when it is asked, and votes as it likes.
const outsiderMoves = ({ id: game, step, order, turn, pair, outsider, seen, voted, options }: OutsiderView) => {
  const movesOf = (me: string): Move[] => {
    if (step === "cards" && !seen.includes(me)) {
      return [{ after: between(2000, 5000), command: () => ({ type: "closeCard", game, person: me }) }];
    }
    if (step === "asking" && turn?.to === me) {
      return [{ after: between(7000, 11_000), command: () => ({ type: "nextPair", game, pair }) }];
    }
    if (step === "voting" && !voted.includes(me)) {
      const others = order.filter(one => one !== me);
      const suspect = others[oneOf(others.length)] ?? me;
      return [{ after: between(2000, 8000), command: () => ({ type: "vote", game, person: me, suspect }) }];
    }
    if (step !== "guessing" || outsider !== me) return [];
    const option = oneOf(options.length);
    return [{ after: between(4000, 8000), command: () => ({ type: "guessTopic", game, option }) }];
  };
  return movesOf;
};

const tabooMoves = ({ id: game, step, no, speaker, judge, card }: TabooView, { people, me }: GameView): Move[] => {
  if (speaker !== me) return [];
  if (step === "ready") return [{ after: between(3000, 6000), command: () => ({ type: "describe", game, no }) }];
  if (step !== "talking" || card === null) return [];
  const guessers = people.filter(({ id, isGone }) => !isGone && id !== speaker && id !== judge);
  const person = guessers[oneOf(guessers.length)]?.id;
  const isPassed = person === undefined || oneOf(4) === 0;
  return [
    {
      after: between(5000, 9000),
      command: at =>
        isPassed ? { type: "passWord", game, card: card.id, at } : { type: "gotWord", game, card: card.id, person, at },
    },
  ];
};

// why: a player on a real phone reads for a few seconds, and is wrong now and then.
const bombMoves = ({ id: game, step, holder, turn }: BombView, me: string | null): Move[] =>
  step !== "burning" || holder !== me
    ? []
    : [{ after: between(2500, 6000), command: at => ({ type: "answerBomb", game, turn, option: oneOf(4), at }) }];

const LIES = ["ثلاث نخلات", "صابون أزرق", "ريش حمام", "كرسي مكسور", "قهوة باردة", "جزمة جدي", "طبق طائر"];

const bluffMoves = (bluff: BluffView, me: string | null): Move[] => {
  const { id: game, step, no, written, voted, answers, own } = bluff;
  if (me === null) return [];
  if (step === "writing" && !written.includes(me)) {
    const text = LIES[oneOf(LIES.length)] ?? "شي ثاني";
    return [{ after: between(4000, 14_000), command: () => ({ type: "writeLie", game, no, person: me, text }) }];
  }
  if (step !== "choosing" || voted.includes(me)) return [];
  const others = answers.filter(({ id }) => id !== own[me]);
  const answer = others[oneOf(others.length)]?.id ?? "none";
  return [{ after: between(3000, 9000), command: () => ({ type: "pickAnswer", game, person: me, answer }) }];
};

const ENDINGS = ["نعال عمي", "كبسة باردة", "بعير يبتسم", "فاتورة كهرباء", "نام وخلّاهم", "شماغ مقلوب", "جدتي تتصل"];

const funnyMoves = ({ id: game, step, no, written, voted, answers, own }: FunnyView, me: string | null): Move[] => {
  if (me === null) return [];
  if (step === "writing" && !written.includes(me)) {
    const text = ENDINGS[oneOf(ENDINGS.length)] ?? "شي ثاني";
    return [{ after: between(4000, 14_000), command: () => ({ type: "writeEnding", game, no, person: me, text }) }];
  }
  if (step !== "choosing" || voted.includes(me)) return [];
  const others = answers.filter(({ id }) => id !== own[me]);
  const answer = others[oneOf(others.length)]?.id ?? "none";
  return [{ after: between(3000, 9000), command: () => ({ type: "pickAnswer", game, person: me, answer }) }];
};

const taleMoves = ({ id: game, step, no, teller, voted }: TaleView, me: string | null): Move[] => {
  if (me === null) return [];
  const isTrue = oneOf(2) === 0;
  if (step === "ready" && teller === me) {
    return [{ after: between(3000, 7000), command: () => ({ type: "chooseTale", game, no, isTrue }) }];
  }
  if (step === "telling" && teller === me) {
    return [{ after: between(9000, 16_000), command: () => ({ type: "endTale", game, no }) }];
  }
  if (step !== "voting" || teller === me || voted.includes(me)) return [];
  return [{ after: between(2000, 7000), command: () => ({ type: "judgeTale", game, no, person: me, isTrue }) }];
};

export const partyMoves = (stage: PartyView, view: GameView): Move[] => {
  const { me } = view;
  switch (stage.kind) {
    case "outsider":
      return me === null ? [] : outsiderMoves(stage)(me);
    case "taboo":
      return tabooMoves(stage, view);
    case "bomb":
      return bombMoves(stage, me);
    case "bluff":
      return bluffMoves(stage, me);
    case "funny":
      return funnyMoves(stage, me);
    case "tale":
      return taleMoves(stage, me);
  }
};
