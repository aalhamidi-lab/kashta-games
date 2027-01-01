import styles from "#web/ui/icon.module.css";

export type IconName =
  | "share"
  | "copy"
  | "sound"
  | "muted"
  | "close"
  | "check"
  | "plus"
  | "minus"
  | "people"
  | "settings"
  | "segments"
  | "trophy"
  | "dice"
  | "crown"
  | "new"
  | "talk"
  | "undo"
  | "remove"
  | "edit"
  | "back"
  | "phone"
  | "tv"
  | "lock"
  | "eye"
  | "install"
  | "more"
  | "stop"
  | "swap"
  | "up"
  | "down"
  | "mix"
  | "about"
  | "grow"
  | "shrink";

export const Icon = ({ name }: { name: IconName }) => (
  <svg aria-hidden="true" className={styles.icon}>
    <use href={`#icon-${name}`} />
  </svg>
);
