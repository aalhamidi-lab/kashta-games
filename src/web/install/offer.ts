import { Store } from "#web/table/store.ts";

// what: the browser's own window for installing. It can be opened once, and an iPhone never has one.
export const offer = new Store<BeforeInstallPromptEvent | null>(null);

// why: the browser offers it before the page is drawn, and its own banner would cover the buttons of a game.
export const keepInstallOffer = () => {
  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    offer.set(event);
  });
  window.addEventListener("appinstalled", () => offer.set(null));
};

export const isInstalled = () =>
  navigator.standalone === true || window.matchMedia("(display-mode: standalone)").matches;
