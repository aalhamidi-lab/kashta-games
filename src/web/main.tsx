import "#web/styles/tokens.css";
import "#web/styles/base.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { App } from "#web/app.tsx";
import { mountArt } from "#web/art/mount-art.ts";
import { keepInstallOffer } from "#web/install/offer.ts";
import { welcomeNewcomer } from "#web/news/seen-news.ts";
import { sendReviews } from "#web/review/kept-reviews.ts";
import { openSoundOnFirstTouch, soundPresses } from "#web/sound/cues.ts";
import { ignoreDoublePresses } from "#web/ui/double-press.ts";
import { keepWritingInSight } from "#web/ui/writing.ts";

keepInstallOffer();
mountArt();
openSoundOnFirstTouch();
soundPresses();
welcomeNewcomer();
keepWritingInSight();
ignoreDoublePresses();

// why: a review that was given without a connection leaves as soon as the page is open with one.
window.addEventListener("online", () => void sendReviews());
window.addEventListener("load", () => {
  void sendReviews();
  // why: until it comes a verse stands in taller letters, and the options would move under the finger that picks one.
  void document.fonts.load('20px "KFGQPC Hafs"', "ٱ").catch(() => null);
  // why: some browsers forbid it in private windows, and the game works without it while there is a connection.
  if ("serviceWorker" in navigator) void navigator.serviceWorker.register("/sw.js").catch(() => null);
});

const root = document.querySelector("#root");
if (root !== null) {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
}
