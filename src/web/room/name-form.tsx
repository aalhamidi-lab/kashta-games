import { MAX_NAME, type PersonView } from "#game/index.ts";
import { useRename } from "#web/room/use-rename.ts";
import { Button } from "#web/ui/button.tsx";

import styles from "#web/host/add-guest.module.css";

interface NameFormProps {
  person: PersonView;
  onDone: () => void;
}

// what: puts another name to someone who is already at the table, with their points and their character.
export const NameForm = ({ person, onDone }: NameFormProps) => {
  const { name, setName, submit } = useRename(person, onDone);
  return (
    <form className={styles.form} onSubmit={submit}>
      <input
        className={styles.input}
        value={name}
        onChange={({ target }) => setName(target.value)}
        maxLength={MAX_NAME}
        aria-label="الاسم الجديد"
        autoComplete="off"
        enterKeyHint="done"
      />
      <Button type="submit" tone="ink" disabled={name.trim() === ""}>
        احفظ
      </Button>
    </form>
  );
};
