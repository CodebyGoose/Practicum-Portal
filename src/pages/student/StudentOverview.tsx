import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarCheck, FileText } from "lucide-react";
import { useApi } from "../../lib/api";

type StudentOverviewData = {
  totalHours: number;
  pendingReports: number;
  openSession: { checkIn: { at: string } } | null;
  siteAssigned: boolean;
};

export function StudentOverview() {
  const api = useApi();
  const [overview, setOverview] = useState<StudentOverviewData | null>(null);

  useEffect(() => {
    void api<{ overview: StudentOverviewData }>("/overview").then((d) => setOverview(d.overview));
  }, [api]);

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-medium text-ink-900">Overview</h2>

      {overview && !overview.siteAssigned && (
        <p className="text-sm text-warning-700 bg-warning-50 rounded px-3 py-2">
          Your professor hasn't assigned a practicum site yet — attendance check-in will be available once
          they do.
        </p>
      )}

      {overview?.openSession && (
        <p className="text-sm text-primary-700 bg-primary-50 rounded px-3 py-2">
          You're currently checked in. <Link to="/student/attendance" className="underline">Go check out</Link>.
        </p>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div className="border border-border rounded bg-surface p-4">
          <CalendarCheck className="h-4 w-4 text-ink-500" />
          <p className="text-2xl font-semibold text-ink-900 mt-2">
            {overview ? overview.totalHours.toFixed(1) : "—"}
          </p>
          <p className="text-xs text-ink-500 mt-0.5">Hours logged</p>
        </div>
        <div className="border border-border rounded bg-surface p-4">
          <FileText className="h-4 w-4 text-ink-500" />
          <p className="text-2xl font-semibold text-ink-900 mt-2">{overview?.pendingReports ?? "—"}</p>
          <p className="text-xs text-ink-500 mt-0.5">Reports pending review</p>
        </div>
      </div>
    </div>
  );
}