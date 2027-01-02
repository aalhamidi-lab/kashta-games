import type { Context, Game } from "#game/index.ts";
import { compare } from "#server/comparer.ts";
import { siteOf, type Env } from "#server/env.ts";

const LONGEST_WAIT_MS = 4000;
// why: if the server restarts while it waits, the room wakes by then and asks again.
export const HOLD_MS = 2 * LONGEST_WAIT_MS;

const questionOf = ({ stage }: Game) =>
  stage?.kind === "bluff" ? `${stage.id} ${stage.no} ${stage.question.id}` : null;

const wait = (ms: number) =>
  new Promise<void>(resolve => {
    setTimeout(resolve, ms);
  });

// why: a model that is late, broken or used up for today must cost the table nothing but four seconds.
export class Comparing {
  private readonly env: Env;
  private question: string | null = null;
  private groups: Context["compared"] = null;

  constructor(env: Env) {
    this.env = env;
  }

  groupsFor(game: Game | undefined): Context["compared"] {
    if (this.env.AI === undefined) return [];
    return game !== undefined && questionOf(game) === this.question ? this.groups : null;
  }

  // what: false when this question has been asked about already.
  async look(game: Game, words: string[]) {
    const question = questionOf(game);
    if (question === this.question) return false;
    this.question = question;
    this.groups = null;
    const groups = await Promise.race([this.ask(words), wait(LONGEST_WAIT_MS).then(() => [])]);
    if (this.question === question) this.groups = groups;
    return true;
  }

  private async ask(words: string[]) {
    const { AI } = this.env;
    try {
      const isFree = AI !== undefined && (await siteOf(this.env).mayCompare());
      return isFree ? await compare(AI, words) : [];
    } catch (error) {
      console.error("the answers were not compared", error);
      return [];
    }
  }
}
