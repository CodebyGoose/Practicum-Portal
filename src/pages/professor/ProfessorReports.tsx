import { useEffect, useState } from "react";
import { ReportList, Report } from "../../components/reports/ReportList";
import { useApi } from "../../lib/api";

export function ProfessorReports() {
  const api = useApi();
  const [reports, setReports] = useState<Report[]>([]);
  const [active, setActive] = useState<Report | null>(null);
  const [feedback, setFeedback] = useState("");

  async function load() {
    const data = await api<{ reports: Report[] }>("/reports");
    setReports(data.reports ?? []);
  }

  useEffect(() => {
    void load();
  }, [api]);

  async function submitReview(status: "approved" | "rejected" | "revision_requested") {
    if (!active) return;
    await api("/reports", {
      method: "PATCH",
      body: JSON.stringify({ reportId: active._id, status, feedback }),
    });
    setActive(null);
    setFeedback("");
    await load();
  }

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-medium text-ink-900">Student reports</h2>
      <ReportList reports={reports} showStudent onReview={setActive} />

      {active && (
        <div className="fixed inset-0 bg-ink-900/30 flex items-center justify-center p-4 z-20">
          <div className="bg-surface border border-border rounded max-w-md w-full p-5 space-y-3">
            <h3 className="text-sm font-medium text-ink-900">Review "{active.title}"</h3>
            <textarea
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="Feedback (optional)"
              rows={3}
              className="w-full px-3 py-2 rounded border border-border bg-surface text-sm text-ink-900"
            />
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => submitReview("approved")}
                className="text-sm px-3 py-1.5 rounded bg-success-500 text-white hover:opacity-90"
              >
                Approve
              </button>
              <button
                onClick={() => submitReview("revision_requested")}
                className="text-sm px-3 py-1.5 rounded bg-warning-500 text-white hover:opacity-90"
              >
                Request revision
              </button>
              <button
                onClick={() => submitReview("rejected")}
                className="text-sm px-3 py-1.5 rounded bg-danger-500 text-white hover:opacity-90"
              >
                Reject
              </button>
              <button
                onClick={() => setActive(null)}
                className="text-sm px-3 py-1.5 rounded border border-border text-ink-700 hover:bg-background ml-auto"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}