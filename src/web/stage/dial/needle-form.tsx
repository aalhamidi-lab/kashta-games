import { useState } from "react";

import type { DialView } from "#game/index.ts";
import { Gauge } from "#web/stage/dial/gauge.tsx";
import { useDial } from "#web/stage/dial/use-dial.ts";
import { Button } from "#web/ui/button.tsx";

import styles from "#web/stage/dial/needle-form.module.css";

const MIDDLE = 50;

interface NeedleFormProps {
  dial: DialView;
  person: string;
  start: number | null;
}

// what: one needle on the strip, moved with a finger or with the keys, and then fixed.
export const NeedleForm = ({ dial, person, start }: NeedleFormProps) => {
  const [place, setPlace] = useState(start ?? MIDDLE);
  const { lean, fix } = useDial(dial);
  const settle = () => lean(person, place);
  return (
    <>
      <Gauge from={dial.from} to={dial.to} target={null}>
        <input
          type="range"
          className={styles.needle}
          min={0}
          max={100}
          value={place}
          aria-label="إبرتك"
          aria-valuetext={`${place} من ١٠٠، من «${dial.from}» إلى «${dial.to}»`}
          onChange={({ target }) => setPlace(Number(target.value))}
          onPointerUp={settle}
          onKeyUp={settle}
        />
      </Gauge>
      <Button tone="ink" size="big" isWide onClick={() => fix(person, place)}>
        ثبّتها
      </Button>
    </>
  );
};
