import "#web/styles/tokens.css";
import "#web/styles/base.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { App } from "#web/app.tsx";
import { mountArt } from "#web/art/mount-art.ts";
import { openSoundOnFirstTouch } from "#web/sound/cues.ts";

mountArt();
openSoundOnFirstTouch();

const root = document.querySelector("#root");
if (root !== null) {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
}
