import type { Command, Refusal } from "#game/index.ts";
import { newKey } from "#web/new-key.ts";
import { steadyNow } from "#web/table/server-clock.ts";

interface Letter {
  id: string;
  command: Command;
  sentAt: number;
  settle: (refusal: Refusal | null) => void;
}

// why: a move stays here until the server says it arrived, so a dropped connection never loses it.
export class Outbox {
  private readonly page = newKey();
  private readonly letters = new Map<string, Letter>();
  private count = 0;

  add(command: Command): { id: string; answer: Promise<Refusal | null> } {
    this.count += 1;
    const id = `${this.page}-${this.count}`;
    const answer = new Promise<Refusal | null>(settle => {
      this.letters.set(id, { id, command, sentAt: steadyNow(), settle });
    });
    return { id, answer };
  }

  settle(id: string, refusal: Refusal | null) {
    this.letters.get(id)?.settle(refusal);
    this.letters.delete(id);
  }

  waiting() {
    return [...this.letters.values()];
  }

  isStuck(patience: number) {
    return this.waiting().some(({ sentAt }) => steadyNow() - sentAt > patience);
  }
}
