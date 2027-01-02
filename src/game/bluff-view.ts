import { wordsInWaiting } from "#game/bluff.ts";
import { playsFor } from "#game/party-rights.ts";
import type { Bluff, BluffAnswer } from "#game/party-types.ts";
import { atTable, personOn } from "#game/people.ts";
import type { Actor, Context, Game } from "#game/types.ts";
import { playsIn } from "#game/writers.ts";

export interface BluffFound extends BluffAnswer {
  voters: string[];
}

export interface BluffView extends Pick<
  Bluff,
  "kind" | "id" | "step" | "no" | "total" | "order" | "isSwapped" | "endsAt" | "gains"
> {
  isMixing: boolean;
  text: string;
  written: string[];
  voted: string[];
  mine: string | null;
  // what: the people without a phone of their own who are played for on this one.
  guests: string[];
  answers: { id: string; text: string }[];
  // why: only a host who does not play is told, and only while it can still be put back.
  dropped: string[];
  // what: for everyone who is played for here, the answer that is theirs, since nobody votes for their own.
  own: Record<string, string>;
  // why: whoever is played for here may find their answer in the words of another, and has to know it is theirs.
  shared: string[];
  // why: who wrote what, and which one is true, leaves the server only when everyone has chosen.
  found: BluffFound[];
  reference: string;
}

const sharedIn = ({ step, answers }: Bluff, here: string[]) =>
  step === "choosing"
    ? answers.flatMap(({ authors }) => (authors.length > 1 ? authors : [])).filter(one => here.includes(one))
    : [];

const foundIn = ({ answers, votes }: Bluff): BluffFound[] =>
  answers.map(answer => ({ ...answer, voters: Object.keys(votes).filter(person => votes[person] === answer.id) }));

export const bluffView = (game: Game, stage: Bluff, actor: Actor, context: Context): BluffView => {
  const { kind, id, step, no, total, order, isSwapped, endsAt, gains, question, lies, answers, votes } = stage;
  const me = personOn(game, actor.device)?.id;
  const guests = atTable(game)
    .filter(person => order.includes(person.id) && person.id !== me && playsFor(game, actor, person.id, context))
    .map(person => person.id);
  const here = me === undefined ? guests : [me, ...guests];
  const own = answers.flatMap(answer =>
    answer.authors.filter(author => here.includes(author)).map(author => [author, answer.id] as const)
  );
  const isShown = step === "shown" || step === "over";
  const isReading = step === "checking" && actor.isHost && !playsIn(game, order, actor.device);
  const mayRead = isReading || step === "choosing";
  return {
    ...{ kind, id, step, no, total, order, isSwapped, endsAt, gains },
    isMixing: wordsInWaiting(game, context) !== null,
    text: question.text,
    written: Object.keys(lies),
    voted: Object.keys(votes),
    mine: me === undefined ? null : (lies[me] ?? null),
    guests,
    answers: mayRead ? answers.map(answer => ({ id: answer.id, text: answer.text })) : [],
    dropped: isReading ? stage.dropped : [],
    own: mayRead ? Object.fromEntries(own) : {},
    shared: sharedIn(stage, here),
    found: isShown ? foundIn(stage) : [],
    reference: isShown ? question.reference : "",
  };
};
