import type { MatesView } from "#game/index.ts";
import { Option } from "#web/stage/choice/option.tsx";
import { MatesCard } from "#web/stage/mates/mates-card.tsx";
import { hasSpokenGuesses, matesStatus, SPEAK_UP } from "#web/stage/mates/mates-words.ts";
import { useMates } from "#web/stage/mates/use-mates.ts";
import { useView } from "#web/table/use-table.ts";

import choice from "#web/stage/choice/choice-stage.module.css";
import same from "#web/stage/same/same-stage.module.css";
import stage from "#web/stage/stage.module.css";

export const MatesStage = ({ ask }: { ask: MatesView }) => {
  const { people, isHost } = useView();
  const isHinted = isHost && !ask.isRevealed && !ask.isUntold && hasSpokenGuesses(ask, people);
  const { me, picked, isOpen, press } = useMates(ask);
  return (
    <>
      <MatesCard ask={ask} me={me} />
      <div className={choice.options} role="group" aria-label="الخيارات">
        {ask.options.map((option, place) => (
          <Option
            key={option}
            ask={ask}
            place={place}
            isVerse={false}
            picked={picked}
            isOpen={isOpen}
            onPick={() => press(place)}
          />
        ))}
      </div>
      {!ask.isRevealed && (
        <p role="status" className={stage.status}>
          {matesStatus(ask, people, { picked, me })}
        </p>
      )}
      {isHinted && <p className={same.hint}>{SPEAK_UP}</p>}
    </>
  );
};
