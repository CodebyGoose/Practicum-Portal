import type { ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";

/**
 * Shared authenticated layout: sidebar + top bar + page content. `compact`
 * narrows the content column for student pages (matches the original layout).
 */
export function AppShell({ title, compact = false, children }: { title: string; compact?: boolean; children: ReactNode }) {
  return (
    <div className="flex">
      <Sidebar />
      <div className="flex-1 min-w-0">
        <TopBar title={title} />
        <main className={`p-6 ${compact ? "max-w-3xl" : "max-w-5xl"}`}>{children}</main>
      </div>
    </div>
  );
}
