import { MAX_NAME } from "#game/index.ts";
import { useAddName } from "#web/host/use-add-name.ts";
import { Button } from "#web/ui/button.tsx";

import styles from "#web/host/add-name.module.css";

// what: seats somebody by name, where everyone plays around one phone.
export const AddName = () => {
  const { name, setName, submit } = useAddName();
  return (
    <form className={styles.form} onSubmit={submit}>
      <input
        className={styles.input}
        value={name}
        onChange={({ target }) => setName(target.value)}
        maxLength={MAX_NAME}
        aria-label="اسم اللاعب"
        placeholder="اسم اللاعب"
        autoComplete="off"
        enterKeyHint="done"
      />
      <Button type="submit" tone="ink" disabled={name.trim() === ""}>
        ضيفه
      </Button>
    </form>
  );
};
