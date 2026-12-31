import { playsFor } from "#game/party-rights.ts";
import type { Funny, FunnyAnswer } from "#game/party-types.ts";
import { atTable, personOn } from "#game/people.ts";
import type { Actor, Context, Game } from "#game/types.ts";
import { playsIn } from "#game/writers.ts";

export interface FunnyFound extends FunnyAnswer {
  voters: string[];
}

export interface FunnyView extends Pick<
  Funny,
  "kind" | "id" | "step" | "no" | "total" | "order" | "opening" | "isSwapped" | "endsAt" | "gains"
> {
  written: string[];
  voted: string[];
  // what: the people without a phone of their own who are played for on this one.
  guests: string[];
  answers: { id: string; text: string }[];
  dropped: string[];
  // what: for everyone who is played for here, the ending that is theirs, since nobody votes for their own.
  own: Record<string, string>;
  // why: who wrote what leaves the server only when everyone has chosen, or people would vote for their friends.
  found: FunnyFound[];
}

export const funnyView = (game: Game, stage: Funny, actor: Actor, context: Context): FunnyView => {
  const { kind, id, step, no, total, order, opening, isSwapped, endsAt, gains, endings, answers, votes } = stage;
  const me = personOn(game, actor.device)?.id;
  const guests = atTable(game)
    .filter(person => order.includes(person.id) && person.id !== me && playsFor(game, actor, person.id, context))
    .map(person => person.id);
  const here = me === undefined ? guests : [me, ...guests];
  const isShown = step === "shown" || step === "over";
  const isReading = step === "checking" && actor.isHost && !playsIn(game, order, actor.device);
  const own = answers.flatMap(answer =>
    answer.authors.filter(author => here.includes(author)).map(author => [author, answer.id] as const)
  );
  return {
    ...{ kind, id, step, no, total, order, opening, isSwapped, endsAt, gains, guests },
    written: Object.keys(endings),
    voted: Object.keys(votes),
    answers: isReading || step === "choosing" ? answers.map(answer => ({ id: answer.id, text: answer.text })) : [],
    dropped: isReading ? stage.dropped : [],
    own: step === "choosing" ? Object.fromEntries(own) : {},
    found: isShown
      ? answers.map(({ id: found, text, authors }) => ({
          id: found,
          text,
          authors,
          voters: Object.keys(votes).filter(one => votes[one] === found),
        }))
      : [],
  };
};
