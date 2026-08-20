import type {
  InputHTMLAttributes,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import clsx from "clsx";

const fieldBase =
  "w-full border border-line bg-cream px-3 py-2.5 text-sm text-ink placeholder:text-ink-soft/60 focus:border-forest transition-colors";

interface FieldWrapProps {
  label?: string;
  error?: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
}

export function FieldWrap({ label, error, required, hint, children }: FieldWrapProps) {
  return (
    <label className="block">
      {label && (
        <span className="mb-1.5 flex items-center gap-1 text-xs font-medium text-ink-soft">
          {label}
          {required && <span className="text-rust">*</span>}
        </span>
      )}
      {children}
      {hint && !error && <p className="mt-1 text-xs text-ink-soft">{hint}</p>}
      {error && <p className="mt-1 text-xs text-rust">{error}</p>}
    </label>
  );
}

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export function Input({ label, error, hint, required, className, ...props }: InputProps) {
  return (
    <FieldWrap label={label} error={error} required={required} hint={hint}>
      <input
        className={clsx(fieldBase, error && "border-rust", className)}
        required={required}
        {...props}
      />
    </FieldWrap>
  );
}

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export function Textarea({
  label,
  error,
  hint,
  required,
  className,
  ...props
}: TextareaProps) {
  return (
    <FieldWrap label={label} error={error} required={required} hint={hint}>
      <textarea
        className={clsx(fieldBase, "resize-none", error && "border-rust", className)}
        required={required}
        {...props}
      />
    </FieldWrap>
  );
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export function Select({
  label,
  error,
  hint,
  required,
  className,
  children,
  ...props
}: SelectProps) {
  return (
    <FieldWrap label={label} error={error} required={required} hint={hint}>
      <select
        className={clsx(fieldBase, error && "border-rust", className)}
        required={required}
        {...props}
      >
        {children}
      </select>
    </FieldWrap>
  );
}
