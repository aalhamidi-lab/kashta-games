// what: runs before the page and notes there where the nasheed plays from, and how long each effect is.
Object.assign(window, {
  AudioBufferSourceNode: class extends AudioBufferSourceNode {
    // why: the effects play once, and only the nasheed goes around.
    start(when = 0, offset = 0) {
      if (this.loop) document.documentElement.dataset.nasheed = String(offset);
      else
        document.documentElement.dataset.effects = `${document.documentElement.dataset.effects ?? ""} ${this.buffer.duration.toFixed(2)}`;
      super.start(when, offset);
    }

    stop(when = 0) {
      if (this.loop) delete document.documentElement.dataset.nasheed;
      super.stop(when);
    }
  },
});
