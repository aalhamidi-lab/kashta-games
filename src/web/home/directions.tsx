import { arabicNumber } from "#web/copy/arabic.ts";

import styles from "#web/home/directions.module.css";
import home from "#web/home/home.module.css";

const STEPS = [
  { name: "ابدأ لمّة", text: "اضغط الزر فوق، وتصير أنت المدير." },
  { name: "نادِ الربع", text: "أرسل الرابط، أو خلّهم يصوّرون الباركود من جوالك." },
  { name: "اختر فقرة", text: "كل فقرة لها طريقة غير، وتقدر تنتقل بينها متى ما بغيت." },
  { name: "العبوا واجمعوا نقاط", text: "الكل يلعب من جواله بنفس اللحظة، والنقاط تنحسب لحالها." },
] as const;

export const Directions = () => (
  <section className={styles.directions}>
    <h2 className={home.heading}>الطريقة</h2>
    <ol className={styles.steps}>
      {STEPS.map(({ name, text }, place) => (
        <li key={name} className={styles.step}>
          <span className={styles.number} aria-hidden="true">
            {arabicNumber(place + 1)}
          </span>
          <h3 className={styles.name}>{name}</h3>
          <p className={styles.text}>{text}</p>
        </li>
      ))}
    </ol>
  </section>
);
