import type { Deck } from "#content/edits.ts";
import type { Bank } from "#content/schema.ts";
import { DECK_FORMS, LEVEL_CHOICES, type Row } from "#web/owner/decks.ts";
import { DraftField } from "#web/owner/draft-field.tsx";
import { useItem } from "#web/owner/use-item.ts";
import type { Change } from "#web/owner/use-owner.ts";
import { Button } from "#web/ui/button.tsx";
import { Chips } from "#web/ui/chips.tsx";
import { ConfirmButton } from "#web/ui/confirm-button.tsx";
import { Sheet } from "#web/ui/sheet.tsx";

import styles from "#web/owner/owner.module.css";

const CATEGORY_LIST = "owner-categories";

interface ItemSheetProps {
  bank: Bank;
  deck: Deck;
  row: Row | null;
  categories: string[];
  change: Change;
  onClose: () => void;
}

export const ItemSheet = ({ bank, deck, row, categories, change, onClose }: ItemSheetProps) => {
  const { draft, fill, submit, remove, isSending } = useItem({ bank, deck, row, change, onClose });
  const { one, fields, isOnePerLine = false, hasLevels = false } = DECK_FORMS[deck];
  const isNew = row === null;
  return (
    <Sheet title={isNew ? `إضافة ${one}` : `تعديل ${one}`} isForm onClose={onClose}>
      <form className={styles.form} onSubmit={submit}>
        {fields.map(field => (
          <DraftField
            key={field.name}
            field={field}
            value={draft[field.name] ?? ""}
            isList={isNew && isOnePerLine}
            suggestions={field.name === "category" ? CATEGORY_LIST : undefined}
            onFill={value => fill(field.name, value)}
          />
        ))}
        {hasLevels && (
          <Chips
            label="المستوى"
            chips={LEVEL_CHOICES.map(({ value, label }) => ({
              key: value,
              label,
              isOn: (draft.level ?? "") === value,
              onPress: () => fill("level", value),
            }))}
          />
        )}
        <datalist id={CATEGORY_LIST}>
          {categories.map(category => (
            <option key={category} value={category} />
          ))}
        </datalist>
        <Button type="submit" tone="chili" size="big" isWide disabled={isSending}>
          {isNew ? "ضيف" : "احفظ"}
        </Button>
        {!isNew && (
          <ConfirmButton question="أكيد؟ اضغط مرة ثانية وينحذف" disabled={isSending} onConfirm={remove}>
            احذف
          </ConfirmButton>
        )}
      </form>
    </Sheet>
  );
};
