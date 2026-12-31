import type { ChoiceView, SureView } from "#game/index.ts";
import { choiceStatus } from "#web/stage/choice/choice-status.ts";
import { Option } from "#web/stage/choice/option.tsx";
import { usePick } from "#web/stage/choice/use-pick.ts";
import { useMe } from "#web/table/use-table.ts";
import { cx } from "#web/ui/cx.ts";
import { Scripture } from "#web/ui/scripture.tsx";

import styles from "#web/stage/choice/choice-stage.module.css";
import stage from "#web/stage/stage.module.css";

// why: in a race all six options must be on the screen at once, and they only are when they stand in pairs.
const ONE_COLUMN = 4;

interface ChoiceStageProps {
  ask: ChoiceView | SureView;
  isVerse?: boolean;
}

export const ChoiceStage = ({ ask, isVerse = false }: ChoiceStageProps) => {
  const me = useMe();
  const isPlaying = ask.kind === "sure" ? ask.canPlay : me !== null;
  const { picked, pick } = usePick(ask);
  const { category, text, options, origins, isRevealed, isClosing } = ask;
  const isMany = options.length > ONE_COLUMN;
  const isOpen = isPlaying && picked === null && !isRevealed && !isClosing;
  return (
    <>
      <div className={stage.card}>
        {category !== "" && !isVerse && <p className={styles.category}>{category}</p>}
        <h2 className={cx(styles.question, isVerse && styles.verse)}>
          <Scripture text={text} isVerse={isVerse} />
        </h2>
      </div>
      <div
        className={cx(styles.options, isMany && styles.many, isVerse && styles.endings)}
        role="group"
        aria-label="الخيارات"
        data-answer={origins.length > 0 ? "" : undefined}
      >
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
      {!isRevealed && <p className={stage.status}>{choiceStatus(ask, { picked, isPlaying })}</p>}
    </>
  );
};
