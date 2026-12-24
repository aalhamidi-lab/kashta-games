import type { AskView, PersonView } from "#game/index.ts";

// what: who has answered and who the table is still waiting for, without saying who was right.
export const whoAnswered = ({ done, waiting }: AskView, people: PersonView[]) =>
  people
    .filter(({ id }) => done.includes(id) || waiting.includes(id))
    .map(({ id, name, face }) => ({ id, name, face, isDone: done.includes(id) }));
