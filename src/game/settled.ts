// why: a phone that says it has sent all it had for this question no longer holds up the answer.
export interface Settled {
  ask: string;
  devices: ReadonlySet<string>;
}
