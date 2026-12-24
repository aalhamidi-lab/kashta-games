import { isScored, type ChoiceView, type RoundKind } from "#game/index.ts";
import { choiceStatus } from "#web/stage/choice/choice-status.ts";
import { Option } from "#web/stage/choice/option.tsx";
import { usePick } from "#web/stage/choice/use-pick.ts";
import { HandAwards } from "#web/stage/hand-awards.tsx";
import { Verdict } from "#web/stage/verdict.tsx";
import { Waiting } from "#web/stage/waiting.tsx";
import { useMe } from "#web/table/use-table.ts";
import { cx } from "#web/ui/cx.ts";
import { Scripture } from "#web/ui/scripture.tsx";

import styles from "#web/stage/choice/choice-stage.module.css";
import stage from "#web/stage/stage.module.css";

// why: in a race all six options must be on the screen at once, and short ones fit in pairs.
const ONE_COLUMN = 4;
const SHORT = 14;

interface ChoiceStageProps {
  ask: ChoiceView;
  segment: RoundKind;
}

export const ChoiceStage = ({ ask, segment }: ChoiceStageProps) => {
  const me = useMe();
  const { picked, pick } = usePick(ask);
  const { category, text, options, reference, isRevealed, isClosing } = ask;
  const isVerse = segment === "verse";
  const isShort = options.length > ONE_COLUMN && options.every(option => option.length <= SHORT);
  const isOpen = me !== null && picked === null && !isRevealed && !isClosing;
  return (
    <>
      <div className={stage.card}>
        {category !== "" && !isVerse && <p className={styles.category}>{category}</p>}
        <h2 className={styles.question}>
          <Scripture text={text} isVerse={isVerse} />
        </h2>
      </div>
      <div className={cx(styles.options, isShort && styles.short)} role="group" aria-label="الخيارات">
        {options.map((option, place) => (
          <Option
            key={option}
            ask={ask}
            place={place}
            isVerse={isVerse}
            picked={picked}
            isOpen={isOpen}
            onPick={() => void pick(place)}
          />
        ))}
      </div>
      {!isRevealed && <p className={stage.status}>{choiceStatus(ask, { picked, isPlaying: me !== null })}</p>}
      {isScored(segment) && <HandAwards />}
      {isRevealed ? <Verdict ask={ask} segment={segment} reference={reference} /> : <Waiting ask={ask} />}
    </>
  );
};
