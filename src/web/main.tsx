import "#web/styles/tokens.css";
import "#web/styles/base.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { App } from "#web/app.tsx";
import { mountArt } from "#web/art/mount-art.ts";
import { openSoundOnFirstTouch } from "#web/sound/cues.ts";
import { keepWritingInSight } from "#web/ui/writing.ts";

mountArt();
openSoundOnFirstTouch();
keepWritingInSight();

window.addEventListener("load", () => {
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
