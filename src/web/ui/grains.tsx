import { cx } from "#web/ui/cx.ts";

import styles from "#web/ui/grains.module.css";

const HOW_MANY = { burst: 14, rain: 32, salt: 26 } as const;
// why: a step that shares nothing with a hundred scatters the grains without two of them falling together.
const STEP = 37;
const HUNDRED = 100;
const TURN = Math.PI * 2;

const grainsOf = (count: number) =>
  Array.from({ length: count }, (_, no) => {
    const scatter = (no * STEP) % HUNDRED;
    const angle = (no / count) * TURN;
    return {
      no,
      place: {
        "--at": scatter,
        "--late": ((no * STEP * STEP) % HUNDRED) / HUNDRED,
        "--x": Math.cos(angle) * (0.6 + (no % 3) * 0.2),
        "--y": Math.sin(angle) * (0.6 + (no % 3) * 0.2),
      },
    };
  });

interface GrainsProps {
  // what: a burst out of one place, a rain over the whole screen, or a pinch of plain salt.
  kind: keyof typeof HOW_MANY;
  className?: string | undefined;
}

export const Grains = ({ kind, className }: GrainsProps) => (
  <span className={cx(styles.grains, styles[kind], className)} aria-hidden="true">
    {grainsOf(HOW_MANY[kind]).map(({ no, place }) => (
      <i key={no} style={place} />
    ))}
  </span>
);
