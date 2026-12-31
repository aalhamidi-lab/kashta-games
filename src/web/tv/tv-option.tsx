import type { ChoiceView, ClueView, MatesView, SureView } from "#game/index.ts";
import { OPTION_LETTERS, shareText } from "#web/copy/arabic.ts";
import { OPTION_COLORS, optionLook } from "#web/stage/choice/option-look.ts";
import { Guessers } from "#web/stage/mates/guessers.tsx";
import { isWithoutFaces } from "#web/stage/plain-faces.ts";
import { cx } from "#web/ui/cx.ts";
import { Grains } from "#web/ui/grains.tsx";
import { Icon } from "#web/ui/icon.tsx";
import { Scripture } from "#web/ui/scripture.tsx";

import styles from "#web/tv/tv-option.module.css";

interface TvOptionProps {
  ask: ChoiceView | ClueView | MatesView | SureView;
  place: number;
  isVerse: boolean;
}

// why: it is drawn as if nobody on this device had picked, so a television in the host's own browser tells nothing.
export const TvOption = ({ ask, place, isVerse }: TvOptionProps) => {
  const { style, icon, votes, share } = optionLook(ask, place, null);
  return (
    <li
      className={cx(styles.option, style !== null && styles[style])}
      style={{ "--badge": OPTION_COLORS[place], "--share": `${share}%`, "--turn": place }}
    >
      {style === "right" && !isVerse && !isWithoutFaces(ask) && <Grains kind="burst" className={styles.grains} />}
      {votes !== null && <span className={styles.bar} />}
      <span className={styles.letter}>{icon === null ? OPTION_LETTERS[place] : <Icon name={icon} />}</span>
      <span className={styles.text}>
        <Scripture text={ask.options[place] ?? ""} isVerse={isVerse} />
      </span>
      {votes !== null && <span className={styles.share}>{shareText(share)}</span>}
      {ask.kind === "mates" && <Guessers ask={ask} place={place} />}
    </li>
  );
};
