import type { AskView, PersonView } from "#game/index.ts";
import { arabicNumber } from "#web/copy/arabic.ts";

// why: who plays for how much is known by now, and tells more beside a face than a tick does.
const noteFor = (ask: AskView, id: string) => {
  const points = ask.kind === "sure" ? ask.sure?.[id] : undefined;
  return points === undefined ? null : arabicNumber(points);
};

// what: who has answered and who the table is still waiting for, without saying who was right.
export const whoAnswered = (ask: AskView, people: PersonView[]) => {
  // why: at that moment everyone already stands beside how sure they are.
  if (ask.kind === "sure" && ask.step === "chosen") return [];
  return people
    .filter(({ id }) => ask.done.includes(id) || ask.waiting.includes(id))
    .map(({ id, name, face }) => ({ id, name, face, isDone: ask.done.includes(id), note: noteFor(ask, id) }));
};
