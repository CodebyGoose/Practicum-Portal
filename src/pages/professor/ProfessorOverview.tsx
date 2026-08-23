import { useEffect, useState } from "react";
import { GraduationCap, FileText, TriangleAlert } from "lucide-react";
import { useApi } from "../../lib/api";

type ProfessorOverviewData = {
  studentCount: number;
  pendingReports: number;
  flaggedAttendance: number;
  canInviteStudents: boolean;
};

export function ProfessorOverview() {
  const api = useApi();
  const [overview, setOverview] = useState<ProfessorOverviewData | null>(null);

  useEffect(() => {
    void api<{ overview: ProfessorOverviewData }>("/overview").then((d) => setOverview(d.overview));
  }, [api]);

  const stats = overview
    ? [
        { label: "Students", value: overview.studentCount, icon: GraduationCap },
        { label: "Reports awaiting review", value: overview.pendingReports, icon: FileText },
        { label: "Flagged attendance", value: overview.flaggedAttendance, icon: TriangleAlert },
      ]
    : [];

  return (
    <div>
      <h2 className="text-lg font-medium text-ink-900">Overview</h2>
      {overview && !overview.canInviteStudents && (
        <p className="text-sm text-warning-700 bg-warning-50 rounded px-3 py-2 mt-3 inline-block">
          Your admin hasn't granted you invite rights yet — you won't be able to invite students until they do.
        </p>
      )}
      <div className="grid grid-cols-3 gap-3 mt-4">
        {stats.map((s) => (
          <div key={s.label} className="border border-border rounded bg-surface p-4">
            <s.icon className="h-4 w-4 text-ink-500" />
            <p className="text-2xl font-semibold text-ink-900 mt-2">{s.value}</p>
            <p className="text-xs text-ink-500 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}