import type { ChoiceView } from "#game/index.ts";
import { counted, OPTION_LETTERS, shareText, VOTES } from "#web/copy/arabic.ts";
import { OPTION_COLORS, optionLook } from "#web/stage/choice/option-look.ts";
import { cx } from "#web/ui/cx.ts";
import { Icon } from "#web/ui/icon.tsx";
import { Scripture } from "#web/ui/scripture.tsx";

import styles from "#web/stage/choice/option.module.css";

// why: the card covers the end of a long question, and the right answer must never be under it.
const bringIntoView = (option: HTMLButtonElement | null) => {
  // why: a frame later the card has told how much it covers.
  requestAnimationFrame(() => option?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
};

interface OptionProps {
  ask: ChoiceView;
  place: number;
  picked: number | null;
  isOpen: boolean;
  isVerse: boolean;
  onPick: () => void;
}

export const Option = ({ ask, place, picked, isOpen, isVerse, onPick }: OptionProps) => {
  const look = optionLook(ask, place, picked);
  const { votes, share } = look;
  return (
    <button
      ref={look.style === "right" ? bringIntoView : null}
      type="button"
      className={cx(styles.option, look.style !== null && styles[look.style])}
      style={{ "--badge": OPTION_COLORS[place], "--share": `${share}%` }}
      disabled={!isOpen}
      aria-pressed={picked === place}
      onClick={onPick}
    >
      {votes !== null && <span className={styles.bar} />}
      <span className={styles.letter}>{look.icon === null ? OPTION_LETTERS[place] : <Icon name={look.icon} />}</span>
      <span className={styles.text}>
        <Scripture text={ask.options[place] ?? ""} isVerse={isVerse} />
      </span>
      {votes !== null && (
        <span className={styles.share} title={counted(votes, VOTES)}>
          {shareText(share)}
        </span>
      )}
    </button>
  );
};
