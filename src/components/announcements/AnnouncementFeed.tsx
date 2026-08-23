import { format } from "date-fns";
import { Megaphone } from "lucide-react";
import { EmptyState } from "../ui/EmptyState";

type Announcement = {
  _id: string;
  title: string;
  body: string;
  createdAt: string;
  authorId?: { name: string; role: string } | string;
};

export function AnnouncementFeed({ announcements }: { announcements: Announcement[] }) {
  if (announcements.length === 0) {
    return (
      <EmptyState
        icon={Megaphone}
        title="No announcements yet"
        description="Updates from your professor will appear here."
      />
    );
  }

  return (
    <ul className="space-y-3">
      {announcements.map((a) => (
        <li key={a._id} className="border border-border rounded bg-surface p-4">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-sm font-medium text-ink-900">{a.title}</p>
            <p className="text-xs text-ink-500 shrink-0">{format(new Date(a.createdAt), "MMM d, h:mm a")}</p>
          </div>
          <p className="text-sm text-ink-700 mt-1.5 whitespace-pre-wrap">{a.body}</p>
          {typeof a.authorId === "object" && <p className="text-xs text-ink-500 mt-2">— {a.authorId.name}</p>}
        </li>
      ))}
    </ul>
  );
}