import { LucideIcon } from "lucide-react";

export function EmptyState({
  icon: Icon,
  title,
  description,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-6 border border-dashed border-border rounded">
      <Icon className="h-6 w-6 text-ink-300" strokeWidth={1.5} />
      <p className="mt-3 text-sm font-medium text-ink-700">{title}</p>
      {description && <p className="mt-1 text-sm text-ink-500 max-w-xs">{description}</p>}
    </div>
  );
}