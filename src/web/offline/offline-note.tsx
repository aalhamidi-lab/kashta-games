import { arabicNumber } from "#web/copy/arabic.ts";
import type { Shelf } from "#web/offline/shelf.ts";
import { useShelf } from "#web/offline/use-shelf.ts";
import { cx } from "#web/ui/cx.ts";
import { Icon } from "#web/ui/icon.tsx";

import styles from "#web/offline/offline-note.module.css";

const textFor = (shelf: Shelf) => {
  switch (shelf.state) {
    case "unknown":
      return null;
    case "ready":
      return "جاهزة بدون نت";
    case "stuck":
      return "ما كمل التحميل، افتح النت شوي";
    case "slow":
      return "النت بطيء، خلّ الصفحة مفتوحة";
    case "coming":
      return `نجهّزها للعب بدون نت… ${arabicNumber(shelf.percent)}٪`;
  }
};

// what: whether this phone has all it takes to play where there is no network.
export const OfflineNote = () => {
  const shelf = useShelf();
  const text = textFor(shelf);
  return (
    text !== null && (
      <small className={cx(styles.note, shelf.state === "ready" && styles.ready)}>
        {shelf.state === "ready" && <Icon name="check" />}
        {text}
      </small>
    )
  );
};
