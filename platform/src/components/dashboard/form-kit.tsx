import type { ReactNode } from "react";

type FieldProps = {
  label: string;
  name?: string;
  type?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  hint?: string;
  error?: string;
  autoComplete?: string;
  minLength?: number;
  maxLength?: number;
  rows?: number;
  children?: ReactNode;
};

export function Field(props: FieldProps) {
  const { label, hint, error, children, rows, onChange, ...rest } = props;
  const common = {
    className: `field__input${error ? " field__input--error" : ""}`,
    name: rest.name,
    value: rest.value,
    defaultValue: rest.defaultValue,
    onChange: onChange ? (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => onChange(e.target.value) : undefined,
    placeholder: rest.placeholder,
    required: rest.required,
    autoComplete: rest.autoComplete,
    minLength: rest.minLength,
    maxLength: rest.maxLength,
  };
  return (
    <label className="field">
      <span className="field__label">{label}</span>
      {children ? <select {...common}>{children}</select> : rows ? <textarea {...common} rows={rows} /> : <input {...common} type={rest.type ?? "text"} />}
      {hint && <span className="field__hint">{hint}</span>}
      {error && <span className="field__error">{error}</span>}
    </label>
  );
}

export function LinkRows({ links, onChange }: { links: string[]; onChange: (links: string[]) => void }) {
  function set(index: number, value: string) {
    const next = links.slice();
    next[index] = value;
    onChange(next);
  }
  function add() { onChange([...links, ""]); }
  function remove(index: number) { onChange(links.filter((_, i) => i !== index)); }
  return (
    <div className="field">
      <span className="field__label">Ссылки</span>
      <div className="link-rows">
        {links.map((link, index) => (
          <div key={index} className="link-row">
            <input className="field__input" value={link} onChange={(e) => set(index, e.target.value)} placeholder="https://..." />
            <button type="button" className="link-row__remove" aria-label="Удалить ссылку" onClick={() => remove(index)}>?</button>
          </div>
        ))}
      </div>
      <button type="button" className="btn btn--ghost" onClick={add}>Добавить ссылку</button>
    </div>
  );
}

export function FormNotice({ tone, children }: { tone: "error" | "success" | "muted"; children: ReactNode }) {
  return <div className={`notice notice--${tone}`} role={tone === "error" ? "alert" : "status"}>{children}</div>;
}