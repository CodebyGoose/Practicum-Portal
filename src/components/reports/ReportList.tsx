import { format } from "date-fns";
import { FileText, ExternalLink } from "lucide-react";
import { Badge } from "../ui/Badge";
import { EmptyState } from "../ui/EmptyState";

export type Report = {
  _id: string;
  title: string;
  fileName: string;
  fileUrl: string;
  status: "pending" | "approved" | "rejected" | "revision_requested";
  feedback?: string;
  submittedAt: string;
  studentId?: { name: string; email: string } | string;
};

const STATUS_TONE = {
  pending: "neutral",
  approved: "success",
  rejected: "danger",
  revision_requested: "warning",
} as const;

const STATUS_LABEL: Record<Report["status"], string> = {
  pending: "Pending review",
  approved: "Approved",
  rejected: "Rejected",
  revision_requested: "Revision requested",
};

export function ReportList({
  reports,
  showStudent = false,
  onReview,
}: {
  reports: Report[];
  showStudent?: boolean;
  onReview?: (report: Report) => void;
}) {
  if (reports.length === 0) {
    return <EmptyState icon={FileText} title="No reports yet" description="Submitted reports will appear here." />;
  }

  return (
    <ul className="divide-y divide-border border border-border rounded bg-surface">
      {reports.map((r) => (
        <li key={r._id} className="p-4 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="text-sm font-medium text-ink-900 truncate">{r.title}</p>
              <Badge tone={STATUS_TONE[r.status]}>{STATUS_LABEL[r.status]}</Badge>
            </div>
            {showStudent && typeof r.studentId === "object" && (
              <p className="text-xs text-ink-500 mt-0.5">{r.studentId.name}</p>
            )}
            <p className="text-xs text-ink-500 mt-1">
              Submitted {format(new Date(r.submittedAt), "MMM d, yyyy h:mm a")}
            </p>
            {r.feedback && <p className="text-sm text-ink-700 mt-2">{r.feedback}</p>}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={r.fileUrl}
              target="_blank"
              rel="noreferrer"
              className="text-xs text-primary-500 hover:text-primary-600 flex items-center gap-1"
            >
              <ExternalLink className="h-3.5 w-3.5" /> {r.fileName}
            </a>
            {onReview && r.status === "pending" && (
              <button
                onClick={() => onReview(r)}
                className="text-xs border border-border rounded px-2 py-1 text-ink-700 hover:bg-background"
              >
                Review
              </button>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}