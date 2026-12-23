import { field, fieldLabel } from "./ui";

interface ChristmasChoiceFieldProps {
  name: string;
  label: string;
  options: { value: string; label: string }[];
  defaultValue?: string;
  sideBySide?: boolean;
}

const visibleChoiceLimit = 5;
const choiceRow = "flex min-h-11 min-w-0 cursor-pointer items-center gap-3 px-3 py-2.5 text-sm hover:bg-budget-subtle has-checked:bg-budget-positive has-checked:font-medium";

export function ChristmasChoiceField({ name, label, options, defaultValue, sideBySide = false }: ChristmasChoiceFieldProps) {
  if (options.length > visibleChoiceLimit) {
    return (
      <label className={fieldLabel}>
        {label}
        <select className={`${field} text-base sm:text-sm`} name={name} defaultValue={defaultValue ?? ""} required>
          <option value="" disabled>Choisir une personne</option>
          {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      </label>
    );
  }

  return (
    <fieldset className="min-w-0">
      <legend className={fieldLabel}>{label}</legend>
      <div className={sideBySide
        ? "mt-1 grid grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-2"
        : "mt-1 divide-y divide-budget-line overflow-hidden rounded-lg border border-budget-control"}>
        {options.map((option) => (
          <label key={option.value} className={sideBySide
            ? `${choiceRow} rounded-lg border border-budget-control`
            : choiceRow}>
            <input
              type="radio"
              name={name}
              value={option.value}
              defaultChecked={defaultValue === option.value}
              required
              className="size-4 shrink-0 accent-budget-accent"
            />
            <span className="min-w-0 wrap-anywhere">{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
