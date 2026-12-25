import { SURE_POINTS, type PersonView, type SureView } from "#game/index.ts";

export const whoIsHowSure = ({ sure }: Pick<SureView, "sure">, people: PersonView[]) =>
  SURE_POINTS.map(points => ({ points, who: people.filter(({ id }) => sure?.[id] === points) }));
