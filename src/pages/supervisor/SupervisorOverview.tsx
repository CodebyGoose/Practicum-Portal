import { useEffect, useState } from "react";
import { GraduationCap, TriangleAlert } from "lucide-react";
import { useApi } from "../../lib/api";

type SupervisorOverviewData = { studentCount: number; flagged: number };

export function SupervisorOverview() {
  const api = useApi();
  const [overview, setOverview] = useState<SupervisorOverviewData | null>(null);

  useEffect(() => {
    void api<{ overview: SupervisorOverviewData }>("/overview").then((d) => setOverview(d.overview));
  }, [api]);

  const stats = overview
    ? [
        { label: "Students at your site(s)", value: overview.studentCount, icon: GraduationCap },
        { label: "Unverified flagged check-ins", value: overview.flagged, icon: TriangleAlert },
      ]
    : [];

  return (
    <div>
      <h2 className="text-lg font-medium text-ink-900">Overview</h2>
      <div className="grid grid-cols-2 gap-3 mt-4">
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