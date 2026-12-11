"use client";

import { useId, useState } from "react";
import { DateField } from "./date-field";
import { DateTimeField, TimeField } from "./time-field";

const FIELD =
  "mt-1 block w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 shadow-sm " +
  "placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500 " +
  "disabled:bg-slate-100 aria-[invalid=true]:border-red-500";

interface FieldProps {
  label: string;
  hint?: string;
  /** Error under the field (for example one of the backend's messages) */
  error?: string;
}

function FieldFooter({ id, hint, error }: { id: string; hint?: string; error?: string }) {
  if (error) return <p id={`${id}-msg`} className="mt-1 text-xs text-red-600">{error}</p>;
  if (hint) return <p id={`${id}-msg`} className="mt-1 text-xs text-slate-500">{hint}</p>;
  return null;
}

/** <Input label="Email" type="email" value={email} onChange={...} /> */
export function Input({ label, hint, error, id, className = "", ...props }: FieldProps & React.InputHTMLAttributes<HTMLInputElement>) {
  const autoId = useId();
  const fieldId = id ?? autoId;

  // Every date field in the app uses our themed calendar instead of the browser's (same props, same onChange)
  if (props.type === "date") {
    const { value, defaultValue, onChange, min, max, name, required, disabled, placeholder } = props;
    return (
      <DateField label={label} hint={hint} error={error} className={className}
        value={value === undefined ? undefined : String(value)}
        defaultValue={defaultValue === undefined ? undefined : String(defaultValue)}
        min={min === undefined ? undefined : String(min)} max={max === undefined ? undefined : String(max)}
        name={name} required={required} disabled={disabled} placeholder={placeholder}
        onChange={(v) =>
          onChange?.({ target: { value: v, name }, currentTarget: { value: v, name } } as unknown as React.ChangeEvent<HTMLInputElement>)
        } />
    );
  }

  // Time and date-and-time fields too: hour/minute menus and the calendar, same onChange as a normal input
  if (props.type === "time" || props.type === "datetime-local") {
    const { value, onChange, min, max, name, required, disabled } = props;
    const emit = (v: string) =>
      onChange?.({ target: { value: v, name }, currentTarget: { value: v, name } } as unknown as React.ChangeEvent<HTMLInputElement>);
    const common = { label, hint, error, className, required, disabled, value: value === undefined ? "" : String(value), onChange: emit };
    return props.type === "time" ? (
      <TimeField {...common} />
    ) : (
      <DateTimeField {...common} min={min === undefined ? undefined : String(min)} max={max === undefined ? undefined : String(max)} />
    );
  }

  if (props.type === "password") {
    return <PasswordInput label={label} hint={hint} error={error} fieldId={fieldId} className={className} props={props} />;
  }

  return (
    <div className={className}>
      <label htmlFor={fieldId} className="block text-sm font-medium text-slate-700">{label}</label>
      <input id={fieldId} aria-invalid={!!error} aria-describedby={`${fieldId}-msg`}
        className={`${FIELD} ${error ? "border-red-500" : "border-slate-300"}`} {...props} />
      <FieldFooter id={fieldId} hint={hint} error={error} />
    </div>
  );
}

/** Every password field gets an eye button to show or hide what was typed. */
function PasswordInput({ label, hint, error, fieldId, className, props }: FieldProps & {
  fieldId: string;
  className: string;
  props: React.InputHTMLAttributes<HTMLInputElement>;
}) {
  const [shown, setShown] = useState(false);
  return (
    <div className={className}>
      <label htmlFor={fieldId} className="block text-sm font-medium text-slate-700">{label}</label>
      <div className="relative">
        <input id={fieldId} aria-invalid={!!error} aria-describedby={`${fieldId}-msg`}
          className={`${FIELD} pr-11 ${error ? "border-red-500" : "border-slate-300"}`} {...props} type={shown ? "text" : "password"} />
        <button type="button" onClick={() => setShown((v) => !v)} aria-label={shown ? "Hide password" : "Show password"}
          aria-pressed={shown} title={shown ? "Hide password" : "Show password"}
          className="absolute right-1.5 top-1/2 mt-0.5 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-brand-700">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
            <circle cx="12" cy="12" r="3" />
            {shown && <path d="M4 4l16 16" />}
          </svg>
        </button>
      </div>
      <FieldFooter id={fieldId} hint={hint} error={error} />
    </div>
  );
}

/** <Select label="Currency" value={c} onChange={...}><option>USD</option></Select> */
export function Select({ label, hint, error, id, className = "", children, ...props }: FieldProps & React.SelectHTMLAttributes<HTMLSelectElement>) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  return (
    <div className={className}>
      <label htmlFor={fieldId} className="block text-sm font-medium text-slate-700">{label}</label>
      <select id={fieldId} aria-invalid={!!error} aria-describedby={`${fieldId}-msg`}
        className={`${FIELD} ${error ? "border-red-500" : "border-slate-300"}`} {...props}>
        {children}
      </select>
      <FieldFooter id={fieldId} hint={hint} error={error} />
    </div>
  );
}

export function Textarea({ label, hint, error, id, className = "", ...props }: FieldProps & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  return (
    <div className={className}>
      <label htmlFor={fieldId} className="block text-sm font-medium text-slate-700">{label}</label>
      <textarea id={fieldId} aria-invalid={!!error} aria-describedby={`${fieldId}-msg`}
        className={`${FIELD} min-h-24 ${error ? "border-red-500" : "border-slate-300"}`} {...props} />
      <FieldFooter id={fieldId} hint={hint} error={error} />
    </div>
  );
}

export function Checkbox({ label, id, className = "", ...props }: { label: React.ReactNode } & React.InputHTMLAttributes<HTMLInputElement>) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  return (
    <div className={`flex items-start gap-2 ${className}`}>
      <input id={fieldId} type="checkbox" className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-brand-600" {...props} />
      <label htmlFor={fieldId} className="text-sm text-slate-700">{label}</label>
    </div>
  );
}