import type { OutsiderView } from "#game/index.ts";
import { playCue } from "#web/sound/cues.ts";
import { CaughtCard } from "#web/stage/party/caught-card.tsx";
import { nameOf } from "#web/stage/party/party-words.ts";
import { Votes } from "#web/stage/party/votes.tsx";
import { useVerdictSound } from "#web/stage/use-verdict-sound.ts";
import { useAct, useView } from "#web/table/use-table.ts";
import { Button } from "#web/ui/button.tsx";
import { useSinglePress } from "#web/ui/use-single-press.ts";

import styles from "#web/stage/party/party.module.css";
import stage from "#web/stage/stage.module.css";

export const GuessPart = ({ game }: { game: OutsiderView }) => {
  const { people, me } = useView();
  const act = useAct();
  const pressOnce = useSinglePress();
  const { id, options, outsider, guests } = game;
  const isMine = outsider === me;
  const canGuess = isMine || (outsider !== null && guests.includes(outsider));
  const name = nameOf(people, outsider ?? "");
  const others = canGuess ? `عطوا ${name} الجوال للاختيار` : `الاختيار عند ${name}`;
  useVerdictSound(game.isCaught ? "cheer" : "oops");

  const pick = (option: number) =>
    pressOnce(() => {
      playCue("tap");
      void act({ type: "guessTopic", game: id, option });
    });
  return (
    <>
      <CaughtCard game={game} />
      <p role="status" className={stage.status}>
        {isMine ? "عرفت الكلمة؟ لك ٥ نقاط" : others}
      </p>
      <div className={styles.options} role="group" aria-label="الكلمات">
        {options.map((option, place) => (
          <Button key={option} size="big" isWide disabled={!canGuess} onClick={() => pick(place)}>
            {option}
          </Button>
        ))}
      </div>
      <Votes game={game} />
    </>
  );
};
