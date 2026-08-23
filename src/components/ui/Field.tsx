import { InputHTMLAttributes } from "react";

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="text-ink-700 font-medium">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`w-full px-3 py-2 rounded border border-border bg-surface text-sm text-ink-900 placeholder:text-ink-300 focus:outline-none focus:ring-1 focus:ring-primary-400 focus:border-primary-400 ${props.className ?? ""}`}
    />
  );
}