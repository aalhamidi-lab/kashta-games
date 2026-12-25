import styles from "#web/stage/line/line-stage.module.css";
import tile from "#web/stage/line/tile.module.css";

interface TilesProps {
  tiles: { word: string; tile: number }[];
  label?: string;
}

// what: the words as they stand, to read and not to press.
export const Tiles = ({ tiles, label = "كلمات البيت" }: TilesProps) => (
  <ul className={styles.pool} aria-label={label}>
    {tiles.map(({ word, tile: place }) => (
      <li key={place} className={tile.tile}>
        {word}
      </li>
    ))}
  </ul>
);
