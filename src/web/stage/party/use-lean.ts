import { useTable } from "#web/table/use-table.ts";

// why: the game counts what was chosen without the button too, and a refusal here needs no words on the screen.
export const useLean = (game: string) => {
  const { act } = useTable();
  return (person: string, choice: string) => void act({ type: "lean", game, person, choice });
};
