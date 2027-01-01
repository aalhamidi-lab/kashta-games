import { inkMessages, NO_DRAWING, withInk, type Drawing, type InkLine, type InkMessage } from "#protocol/ink.ts";
import { Store } from "#web/table/store.ts";

// why: a finger moves sixty times a second, and the others see it as one movement at five.
const SEND_EVERY_MS = 200;

// what: the drawing as this phone knows it, whether it is drawn here or comes from another phone.
export class InkBoard {
  private readonly transmit: (message: InkMessage) => void;
  private readonly store = new Store<Drawing>(NO_DRAWING);
  private ownPaper = "";
  private unsent: number | null = null;
  private timer: number | undefined;

  constructor(transmit: (message: InkMessage) => void) {
    this.transmit = transmit;
  }

  readonly subscribe = this.store.subscribe;
  readonly get = this.store.get;

  readonly draw = (paper: string, no: number, lines: InkLine[]) => {
    this.store.set(withInk(this.store.get(), { paper, no, lines }));
    this.ownPaper = paper;
    this.unsent = Math.min(this.unsent ?? no, no);
    this.timer ??= window.setTimeout(this.send, SEND_EVERY_MS);
  };

  // why: whoever draws knows best what is on the paper, and what comes back from the server may be older.
  hear(message: InkMessage) {
    if (message.paper !== this.ownPaper) this.store.set(withInk(this.store.get(), message));
  }

  // why: lines that were on their way when the connection was lost never arrived.
  sendAgain() {
    if (this.ownPaper === "" || this.ownPaper !== this.store.get().paper) return;
    this.unsent = 0;
    this.send();
  }

  close() {
    window.clearTimeout(this.timer);
    this.timer = undefined;
  }

  private readonly send = () => {
    this.close();
    if (this.unsent === null) return;
    const from = Math.min(this.unsent, this.store.get().lines.length);
    this.unsent = null;
    for (const message of inkMessages(this.store.get(), from)) this.transmit(message);
  };
}
