import { NO_DRAWING, inkMessages, withInk, type Drawing, type InkMessage } from "#protocol/ink.ts";
import { send } from "#server/phones.ts";

const SAVED_AS = "ink";
const SAVE_EVERY_MS = 1500;

// what: the drawing that is on now. It is no part of the game, which would grow with every line and go to everyone.
export class Ink {
  private readonly storage: DurableObjectStorage;
  private drawing: Drawing;
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(storage: DurableObjectStorage) {
    this.storage = storage;
    this.drawing = storage.kv.get<Drawing>(SAVED_AS) ?? NO_DRAWING;
  }

  hear(from: WebSocket, message: InkMessage, phones: readonly WebSocket[]) {
    const next = withInk(this.drawing, message);
    if (next === this.drawing) return;
    this.drawing = next;
    for (const phone of phones) if (phone !== from) send(phone, message);
    // why: a room that waits for this does not fall asleep before it, and each save counts against a day's allowance.
    this.timer ??= setTimeout(() => this.save(), SAVE_EVERY_MS);
  }

  // why: whoever comes back in the middle of a drawing sees all of it at once.
  showTo(phone: WebSocket, paper: string) {
    if (this.drawing.paper !== paper || this.drawing.lines.length === 0) return;
    for (const message of inkMessages(this.drawing, 0)) send(phone, message);
  }

  forget() {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
    this.drawing = NO_DRAWING;
  }

  private save() {
    this.timer = null;
    this.storage.kv.put(SAVED_AS, this.drawing);
  }
}
