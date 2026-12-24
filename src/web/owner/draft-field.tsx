import type { FieldSpec } from "#web/owner/decks.ts";
import { Field } from "#web/ui/field.tsx";
import { Select } from "#web/ui/select.tsx";
import { TextArea } from "#web/ui/text-area.tsx";

const MOST_PASTED = 20_000;

interface DraftFieldProps {
  field: FieldSpec;
  value: string;
  // what: the form takes a list here, one item in each line.
  isList: boolean;
  suggestions: string | undefined;
  onFill: (value: string) => void;
}

export const DraftField = ({ field, value, isList, suggestions, onFill }: DraftFieldProps) => {
  const { label, max, hint, choices, isLong = false, isOptional = false } = field;
  const shared = { value, required: !isOptional, label: isOptional ? `${label} (اختياري)` : label };
  if (choices !== undefined) {
    const options = [{ value: "", label: "اختر من القائمة" }, ...choices];
    return <Select label={shared.label} value={value} options={options} onChange={onFill} />;
  }
  return isLong ? (
    <TextArea
      {...shared}
      maxLength={isList ? MOST_PASTED : max}
      hint={isList ? "تقدر تلصق أكثر من واحد، كل واحد في سطر" : hint}
      onChange={({ target }) => onFill(target.value)}
    />
  ) : (
    <Field {...shared} maxLength={max} list={suggestions} onChange={({ target }) => onFill(target.value)} />
  );
};
