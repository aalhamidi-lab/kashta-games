// what: Safari has this, and the compiler's own list of browser parts does not name it yet.
interface AudioSession {
  type: "auto" | "playback";
}

interface Navigator {
  readonly audioSession?: AudioSession;
}
