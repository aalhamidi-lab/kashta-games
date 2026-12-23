import styles from "#web/stage/line/line-stage.module.css";
import tile from "#web/stage/line/tile.module.css";

interface TilesProps {
  tiles: { word: string; tile: number }[];
}

// what: the words as they stand, to read and not to press.
export const Tiles = ({ tiles }: TilesProps) => (
  <ul className={styles.pool} aria-label="كلمات البيت">
    {tiles.map(({ word, tile: place }) => (
      <li key={place} className={tile.tile}>
        {word}
      </li>
    ))}
  </ul>
);
