import { useState } from "react";

import type { Bank } from "#content/schema.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { GROUP_NAME, GROUPS, SEGMENT_NAME } from "#web/copy/segments.ts";
import { DECK_FORMS, DECK_SEGMENTS, GROUP_DECKS, type Row } from "#web/owner/decks.ts";
import { ItemSheet } from "#web/owner/item-sheet.tsx";
import type { Change } from "#web/owner/use-owner.ts";
import { useRows } from "#web/owner/use-rows.ts";
import { Button } from "#web/ui/button.tsx";
import { Chips } from "#web/ui/chips.tsx";
import { GroupHead } from "#web/ui/group-head.tsx";
import { Icon } from "#web/ui/icon.tsx";
import { Scripture } from "#web/ui/scripture.tsx";
import { Select } from "#web/ui/select.tsx";

import styles from "#web/owner/owner.module.css";

interface ContentPanelProps {
  bank: Bank;
  change: Change;
}

export const ContentPanel = ({ bank, change }: ContentPanelProps) => {
  const { deck, chooseDeck, category, chooseCategory, wanted, lookFor, total, rows, showMore } = useRows(bank);
  const [open, setOpen] = useState<Row | "new" | null>(null);
  const categories = [...new Set(bank.questions.map(question => question.category))];
  const { one } = DECK_FORMS[deck];
  return (
    <section className={styles.panel}>
      {GROUPS.map(group => (
        <section key={group} className={styles.group}>
          <GroupHead group={group} />
          <Chips
            label={GROUP_NAME[group]}
            isLabelHidden
            chips={GROUP_DECKS[group].map(name => ({
              key: name,
              label: `${DECK_FORMS[name].title} (${arabicNumber(bank[name].length)})`,
              isOn: name === deck,
              onPress: () => chooseDeck(name),
            }))}
          />
        </section>
      ))}
      <p className={styles.count}>
        {`تطلع في ${DECK_SEGMENTS[deck].map(segment => `«${SEGMENT_NAME[segment]}»`).join(" و")}`}
      </p>
      {deck === "questions" && (
        <Select
          label="الفئة"
          value={category}
          options={[{ value: "", label: "كل الفئات" }, ...categories.map(name => ({ value: name, label: name }))]}
          onChange={chooseCategory}
        />
      )}
      <Button tone="chili" size="big" isWide onClick={() => setOpen("new")}>
        <Icon name="plus" />
        {`ضيف ${one}`}
      </Button>
      <input
        type="search"
        className={styles.search}
        value={wanted}
        aria-label="ابحث"
        placeholder="ابحث"
        autoComplete="off"
        onChange={({ target }) => lookFor(target.value)}
      />
      <p role="status" className={styles.count}>
        {total === 0 ? "ما لقينا شي" : `العدد: ${arabicNumber(total)}`}
      </p>
      <ul className={styles.rows}>
        {rows.map(row => (
          <li key={row.id}>
            <button type="button" className={styles.row} onClick={() => setOpen(row)}>
              <span className={styles.words}>
                <strong>
                  <Scripture text={row.title} />
                </strong>
                <small>
                  <Scripture text={row.note} />
                </small>
              </span>
              <Icon name="edit" />
            </button>
          </li>
        ))}
      </ul>
      {showMore !== null && <Button onClick={showMore}>اعرض أكثر</Button>}
      {open !== null && (
        <ItemSheet
          deck={deck}
          row={open === "new" ? null : open}
          categories={categories}
          change={change}
          onClose={() => setOpen(null)}
        />
      )}
    </section>
  );
};
