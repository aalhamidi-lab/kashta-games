import { useEffect } from "react";

import { headingForKey, type Heading } from "#web/stage/maze/maze-moves.ts";
import { Button } from "#web/ui/button.tsx";

import styles from "#web/stage/maze/maze-stage.module.css";

const ARROWS: { heading: Heading; label: string; sign: string }[] = [
  { heading: "up", label: "فوق", sign: "▲" },
  { heading: "right", label: "يمين", sign: "▶" },
  { heading: "left", label: "يسار", sign: "◀" },
  { heading: "down", label: "تحت", sign: "▼" },
];

// what: four arrows under the maze, and the arrow keys of a keyboard for whoever has one.
export const MazePad = ({ onSteer }: { onSteer: (heading: Heading) => void }) => {
  useEffect(() => {
    const press = ({ key }: KeyboardEvent) => {
      const heading = headingForKey(key);
      if (heading !== null) onSteer(heading);
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, [onSteer]);
  return (
    <div className={styles.pad} role="group" aria-label="حرّك الضب">
      {ARROWS.map(({ heading, label, sign }) => (
        <Button key={heading} className={styles[heading]} aria-label={label} onPointerDown={() => onSteer(heading)}>
          {sign}
        </Button>
      ))}
    </div>
  );
};
