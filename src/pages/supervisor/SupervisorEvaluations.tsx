import { ClipboardList } from "lucide-react";
import { EmptyState } from "../../components/ui/EmptyState";

// Evaluation forms are intentionally left as a stub here — the shape
// (criteria, scoring, submission) should be defined with the program's
// actual rubric before building the form UI.
export function SupervisorEvaluations() {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-medium text-ink-900">Evaluations</h2>
      <EmptyState
        icon={ClipboardList}
        title="Evaluation forms not yet configured"
        description="Define your program's rubric to enable structured student evaluations here."
      />
    </div>
  );
}