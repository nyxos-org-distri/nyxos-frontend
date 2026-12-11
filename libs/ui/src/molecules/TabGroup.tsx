export interface TabOption<T extends string> {
  value: T;
  label: string;
}

export interface TabGroupProps<T extends string> {
  options: TabOption<T>[];
  activeValue: T;
  onChange: (value: T) => void;
}

export function TabGroup<T extends string>({
  options,
  activeValue,
  onChange,
}: TabGroupProps<T>) {
  return (
    <div className="tabs" role="tablist">
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          role="tab"
          aria-selected={activeValue === opt.value}
          className={`tab ${activeValue === opt.value ? 'active' : ''}`}
          onClick={() => onChange(opt.value)}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
