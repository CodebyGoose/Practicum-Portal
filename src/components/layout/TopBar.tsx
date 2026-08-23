import { UserButton } from "@clerk/react";
import { ROLE_LABELS } from "../../lib/roles";
import { useAppUser } from "../../lib/app-user";

export function TopBar({ title }: { title: string }) {
  const { user } = useAppUser();
  if (!user) return null;

  return (
    <header className="h-14 border-b border-border bg-surface flex items-center justify-between px-6 sticky top-0 z-10">
      <div>
        <h1 className="text-sm font-semibold text-ink-900">{title}</h1>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-xs text-ink-500 border border-border rounded px-2 py-1">
          {ROLE_LABELS[user.role]}
        </span>
        <UserButton />
      </div>
    </header>
  );
}
