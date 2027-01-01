import type {
  BluffView,
  BombView,
  DialView,
  FunnyView,
  OutsiderView,
  SketchView,
  StageView,
  TabooView,
  TaleView,
} from "#game/index.ts";

export type PartyView = OutsiderView | TabooView | BombView | BluffView | FunnyView | TaleView | SketchView | DialView;

const KINDS: ReadonlySet<string> = new Set<PartyView["kind"]>([
  "outsider",
  "taboo",
  "bomb",
  "bluff",
  "funny",
  "tale",
  "sketch",
  "dial",
]);

export const isPartyView = (stage: StageView | null): stage is PartyView => stage !== null && KINDS.has(stage.kind);

// what: names the part that shows now, so that a page which was scrolled down starts the next one from its top.
export const partOfParty = (stage: PartyView) =>
  stage.kind === "outsider" ? `${stage.id} ${stage.step}` : `${stage.id} ${stage.step} ${stage.no}`;
