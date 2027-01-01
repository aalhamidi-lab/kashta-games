import type { PersonView, Title, Titles } from "#game/index.ts";
import { useCueAt } from "#web/sound/use-cue-at.ts";
import { useCountPassed } from "#web/table/use-clock.ts";
import { useView } from "#web/table/use-table.ts";

export interface Titled extends Title {
  who: PersonView;
}

const known = (given: Title[], people: PersonView[]): Titled[] =>
  given.flatMap(title => {
    const who = people.find(({ id }) => id === title.person);
    return who === undefined ? [] : [{ ...title, who }];
  });

// what: the titles that are out by now, and the one everyone looks at until the next comes.
export const useTitles = ({ given, opensAt, each, isOut }: Titles) => {
  const { people, me } = useView();
  const passed = useCountPassed(given.map((_, place) => opensAt + place * each));
  const count = isOut ? given.length : Math.max(1, passed);
  useCueAt(isOut || count === given.length ? null : opensAt + count * each, "sign");
  const out = known(given.slice(0, count), people);
  const mine = out.filter(({ person }) => person === me);
  const rest = out.filter(({ person }) => person !== me);
  return {
    count,
    now: isOut ? undefined : out.at(-1),
    // why: what came before stands below the one that is being called, newest first.
    before: isOut ? [] : out.slice(0, -1).reverse(),
    all: isOut ? [...mine, ...rest] : [],
  };
};
