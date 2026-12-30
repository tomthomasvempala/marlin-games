import { useId, type InputHTMLAttributes } from "react";

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
}

export function TextField({ label, hint, className = "", id, ...props }: TextFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <label htmlFor={inputId} className="flex flex-col gap-1.5">
      <span className="smallcaps text-ink-700">{label}</span>
      <input
        id={inputId}
        className={`min-h-12 rounded-[3px] border border-ink-700/45 bg-parchment-50/70 px-4 text-lg text-ink-900 shadow-[inset_0_1px_3px_rgb(43_27_16/0.15)] transition placeholder:text-ink-400/70 placeholder:italic focus:border-blood-600 focus:bg-parchment-50 focus:ring-1 focus:ring-blood-600 focus:outline-none ${className}`}
        {...props}
      />
      {hint && <span className="text-sm text-ink-500 italic">{hint}</span>}
    </label>
  );
}
