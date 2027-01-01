import { MAX_PRIZE } from "#game/index.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { usePrizes } from "#web/host/use-prizes.ts";
import { Button } from "#web/ui/button.tsx";
import { Field } from "#web/ui/field.tsx";

import styles from "#web/host/title-panel.module.css";

export const PrizesPanel = () => {
  const { prizes, setPrize, submit, isSame } = usePrizes();
  return (
    <form className={styles.fresh} onSubmit={submit}>
      <p>
        جوائز الصناديق: الفايز يختار صندوق من ثلاثة في الختام. اكتب اللي تبيه فيها، واللي تخليه فاضي نحط فيه شي من عندنا.
        الجائزة هدية من المدير، ولا تجمعون لها فلوس من اللاعبين.
      </p>
      {prizes.map((prize, place) => (
        <Field
          // oxlint-disable-next-line react/no-array-index-key -- why: each box is known only by its place.
          key={place}
          label={`الصندوق ${arabicNumber(place + 1)}`}
          value={prize}
          maxLength={MAX_PRIZE}
          placeholder="مثل: اختيار عشا الكشتة الجاية"
          onChange={({ target }) => setPrize(place, target.value)}
        />
      ))}
      <Button type="submit" tone="ink" disabled={isSame}>
        ثبّت الجوائز
      </Button>
    </form>
  );
};
