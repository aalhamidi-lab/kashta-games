import type { BombView } from "#game/index.ts";
import { OPTION_LETTERS } from "#web/copy/arabic.ts";
import { OPTION_COLORS } from "#web/stage/choice/option-look.ts";
import { useBomb } from "#web/stage/party/use-bomb.ts";
import { cx } from "#web/ui/cx.ts";
import { Icon } from "#web/ui/icon.tsx";

import option from "#web/stage/choice/option.module.css";
import styles from "#web/stage/party/bomb.module.css";

const lookOf = (place: number, picked: number | null, right: number | null) => {
  if (right === place) return "right";
  if (picked === place) return right === null ? "picked" : "wrong";
  return picked === null ? null : "dim";
};

const ICON = { right: "check", wrong: "close" } as const;

export const BombOptions = ({ bomb }: { bomb: BombView }) => {
  const { mine, answer } = useBomb(bomb);
  const { question, right } = bomb;
  return (
    <div className={styles.options} role="group" aria-label="الخيارات">
      {question?.options.map((text, place) => {
        const look = lookOf(place, mine, right);
        return (
          <button
            key={text}
            type="button"
            className={cx(option.option, look !== null && option[look])}
            style={{ "--badge": OPTION_COLORS[place] }}
            disabled={mine !== null}
            onClick={() => answer(place)}
          >
            <span className={option.letter}>
              {look === "right" || look === "wrong" ? <Icon name={ICON[look]} /> : OPTION_LETTERS[place]}
            </span>
            <span className={option.text}>{text}</span>
          </button>
        );
      })}
    </div>
  );
};
