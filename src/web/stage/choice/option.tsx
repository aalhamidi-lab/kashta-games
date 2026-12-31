import type { ChoiceView, ClueView, MatesView, SureView } from "#game/index.ts";
import { counted, OPTION_LETTERS, shareText, VOTES } from "#web/copy/arabic.ts";
import { OPTION_COLORS, optionLook } from "#web/stage/choice/option-look.ts";
import { Guessers } from "#web/stage/mates/guessers.tsx";
import { cx } from "#web/ui/cx.ts";
import { Icon } from "#web/ui/icon.tsx";
import { Scripture } from "#web/ui/scripture.tsx";

import styles from "#web/stage/choice/option.module.css";

interface OptionProps {
  ask: ChoiceView | ClueView | MatesView | SureView;
  place: number;
  picked: number | null;
  isOpen: boolean;
  isVerse: boolean;
  onPick: () => void;
}

export const Option = ({ ask, place, picked, isOpen, isVerse, onPick }: OptionProps) => {
  const look = optionLook(ask, place, picked);
  const { votes, share } = look;
  const origin = ask.origins[place] ?? "";
  return (
    <button
      type="button"
      data-answer={look.style === "right" ? "" : undefined}
      className={cx(styles.option, look.style !== null && styles[look.style], origin !== "" && styles.sourced)}
      style={{ "--badge": OPTION_COLORS[place], "--share": `${share}%`, "--turn": place }}
      disabled={!isOpen}
      aria-pressed={picked === place}
      onClick={onPick}
    >
      {votes !== null && <span className={styles.bar} />}
      <span className={styles.letter}>{look.icon === null ? OPTION_LETTERS[place] : <Icon name={look.icon} />}</span>
      <span className={styles.text}>
        <Scripture text={ask.options[place] ?? ""} isVerse={isVerse} />
        {origin !== "" && <span className={styles.origin}>{origin}</span>}
      </span>
      {votes !== null && (
        <span className={styles.share} title={counted(votes, VOTES)}>
          {shareText(share)}
        </span>
      )}
      {ask.kind === "mates" && <Guessers ask={ask} place={place} />}
    </button>
  );
};
