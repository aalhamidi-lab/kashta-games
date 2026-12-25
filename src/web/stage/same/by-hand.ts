import type { PersonView } from "#game/index.ts";

// what: whether this person has no phone here to speak for them, so that the host puts up their hand.
export const isByHand = ({ hasPhone, isHere }: PersonView) => !(hasPhone && isHere);
