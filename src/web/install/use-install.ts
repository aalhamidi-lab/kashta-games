import { useState } from "react";

import { offer } from "#web/install/offer.ts";

// what: opens the browser's own window for installing, or else the steps to do it by hand.
export const useInstall = () => {
  const [isExplaining, setIsExplaining] = useState(false);
  const install = async () => {
    const browserWindow = offer.get();
    offer.set(null);
    if (browserWindow === null) setIsExplaining(true);
    else await browserWindow.prompt().catch(() => setIsExplaining(true));
  };
  return { isExplaining, install, close: () => setIsExplaining(false) };
};
