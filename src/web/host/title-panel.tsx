import { MAX_TITLE } from "#game/index.ts";
import { PrizesPanel } from "#web/host/prizes-panel.tsx";
import { useTitles } from "#web/host/use-titles.ts";
import { useAct } from "#web/table/use-table.ts";
import { Button } from "#web/ui/button.tsx";
import { ConfirmButton } from "#web/ui/confirm-button.tsx";
import { Field } from "#web/ui/field.tsx";

import styles from "#web/host/title-panel.module.css";

export const TitlePanel = () => {
  const act = useAct();
  const { title, tagline, setTitle, setTagline, submit, isSame } = useTitles();
  return (
    <>
      <form className={styles.form} onSubmit={submit}>
        <Field
          label="عنوان اللمّة"
          value={title}
          maxLength={MAX_TITLE}
          onChange={({ target }) => setTitle(target.value)}
        />
        <Field
          label="العبارة اللي تحته"
          value={tagline}
          maxLength={MAX_TITLE}
          onChange={({ target }) => setTagline(target.value)}
        />
        <Button type="submit" tone="ink" disabled={isSame || title.trim() === ""}>
          احفظ
        </Button>
      </form>
      <PrizesPanel />
      <div className={styles.fresh}>
        <p>لمّة جديدة: يطلع كل اللاعبين وتنمسح النقاط، ويسجّلون من جديد. والأسئلة اللي مرت عليكم ما تتكرر.</p>
        <ConfirmButton question="أكيد؟ يطلع الكل وتنمسح النقاط" onConfirm={() => void act({ type: "newGame" })}>
          ابدأ لمّة جديدة
        </ConfirmButton>
      </div>
    </>
  );
};
