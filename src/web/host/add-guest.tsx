import { MAX_NAME } from "#game/index.ts";
import { useAddGuest } from "#web/host/use-add-guest.ts";
import { useTable } from "#web/table/use-table.ts";
import { Button } from "#web/ui/button.tsx";

import styles from "#web/host/add-guest.module.css";

// what: seats someone who has no phone of their own.
export const AddGuest = () => {
  const { isSolo } = useTable();
  const { name, setName, submit } = useAddGuest();
  const label = isSolo ? "اسم اللاعب" : "اسم لاعب بدون جوال";
  return (
    <form className={styles.form} onSubmit={submit}>
      <input
        className={styles.input}
        value={name}
        onChange={({ target }) => setName(target.value)}
        maxLength={MAX_NAME}
        aria-label={label}
        placeholder={label}
        autoComplete="off"
        enterKeyHint="done"
      />
      <Button type="submit" tone="ink" disabled={name.trim() === ""}>
        ضيفه
      </Button>
    </form>
  );
};
