// what: Chrome offers this, and the compiler's own list of browser parts does not name it.
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface WindowEventMap {
  beforeinstallprompt: BeforeInstallPromptEvent;
}

interface Navigator {
  // what: only an iPhone has it, and there it says whether the page was opened from the home screen.
  readonly standalone?: boolean;
}
