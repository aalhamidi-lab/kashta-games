// what: runs in a page before its own code, and writes there from which second it plays the nasheed.
Object.assign(window, {
  AudioBufferSourceNode: class extends AudioBufferSourceNode {
    // why: the effects play once, and only the nasheed goes around.
    start(when = 0, offset = 0) {
      if (this.loop) document.documentElement.dataset.nasheed = String(offset);
      super.start(when, offset);
    }

    stop(when = 0) {
      if (this.loop) delete document.documentElement.dataset.nasheed;
      super.stop(when);
    }
  },
});
