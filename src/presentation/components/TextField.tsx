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
      <span className="text-sm font-medium text-slate-300">{label}</span>
      <input
        id={inputId}
        className={`min-h-12 rounded-2xl bg-white/5 px-4 text-base text-white ring-1 ring-white/10 transition placeholder:text-slate-500 focus:bg-white/8 focus:ring-2 focus:ring-cyan-300 focus:outline-none ${className}`}
        {...props}
      />
      {hint && <span className="text-xs text-slate-500">{hint}</span>}
    </label>
  );
}
