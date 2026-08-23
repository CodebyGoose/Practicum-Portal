import { useEffect, useState } from "react";
import { ReportUpload } from "../../components/reports/ReportUpload";
import { ReportList, Report } from "../../components/reports/ReportList";
import { useApi } from "../../lib/api";

export function StudentReports() {
  const api = useApi();
  const [reports, setReports] = useState<Report[]>([]);

  async function load() {
    const data = await api<{ reports: Report[] }>("/reports");
    setReports(data.reports ?? []);
  }

  useEffect(() => {
    void load();
  }, [api]);

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-medium text-ink-900">Reports</h2>
      <ReportUpload onSubmitted={() => void load()} />
      <ReportList reports={reports} />
    </div>
  );
}