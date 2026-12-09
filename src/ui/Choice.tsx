/** A small set of mutually exclusive options as pressed/unpressed buttons inside a labelled group. */

interface Props<T extends string> {
  readonly label: string;
  readonly options: readonly T[];
  readonly value: T;
  readonly names: Readonly<Record<T, string>>;
  readonly onChange: (value: T) => void;
  /** BCP 47 tag per option, when the option names are in different languages. */
  readonly langs?: Readonly<Record<T, string>>;
}

export function Choice<T extends string>({ label, options, value, names, onChange, langs }: Props<T>) {
  return (
    <div className="choice" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option}
          type="button"
          lang={langs?.[option]}
          aria-pressed={option === value}
          onClick={() => {
            onChange(option);
          }}
        >
          {names[option]}
        </button>
      ))}
    </div>
  );
}
