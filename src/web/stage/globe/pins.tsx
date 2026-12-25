import { COUNTRIES, countryName } from "#content/countries.ts";
import type { GlobeView } from "#game/index.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { crowdsOn } from "#web/stage/globe/on-globe.ts";
import { useView } from "#web/table/use-table.ts";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/stage/globe/pins.module.css";

// what: what stands on the globe once the answer is out: its name, and the faces of everyone where they pressed.
export const Pins = ({ ask }: { ask: GlobeView }) => {
  const { people } = useView();
  const { right } = ask;
  const capital = COUNTRIES.get(right ?? "")?.capital ?? "";
  return right === null ? null : (
    <>
      {crowdsOn(ask, people).map(({ country, faces, more }) => (
        <div key={country} data-at={country} className={styles.crowd}>
          <p className={styles.faces}>
            {faces.map(({ id, face }) => (
              <Face key={id} face={face} />
            ))}
            {more > 0 && <span className={styles.more}>{`+${arabicNumber(more)}`}</span>}
          </p>
          {country !== right && (
            <p className={styles.name}>
              <span className={styles.words}>{countryName(country)}</span>
              <span className={styles.way} />
            </p>
          )}
        </div>
      ))}
      <div data-at={right} data-answer-tag="" className={styles.answer}>
        <strong className={styles.country}>{countryName(right)}</strong>
        {capital !== "" && (
          <span className={styles.capital}>{`عاصمتها ${capital === countryName(right) ? "بنفس الاسم" : capital}`}</span>
        )}
      </div>
    </>
  );
};
