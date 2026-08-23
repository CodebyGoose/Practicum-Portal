import { format } from "date-fns";
import { Badge } from "../ui/Badge";
import { EmptyState } from "../ui/EmptyState";
import { CalendarCheck } from "lucide-react";

type Row = {
  _id: string;
  studentId?: { name: string; email: string } | string;
  checkIn: { at: string; withinFence: boolean; distanceFromSiteMeters: number };
  checkOut?: { at: string; withinFence: boolean; distanceFromSiteMeters: number };
  hoursLogged?: number;
  flagged: boolean;
};

export function AttendanceTable({ records, showStudent = false }: { records: Row[]; showStudent?: boolean }) {
  if (records.length === 0) {
    return (
      <EmptyState
        icon={CalendarCheck}
        title="No attendance records yet"
        description="Check-ins will appear here once logged."
      />
    );
  }

  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-left text-ink-500 border-b border-border">
          {showStudent && <th className="py-2 pr-4 font-medium">Student</th>}
          <th className="py-2 pr-4 font-medium">Check-in</th>
          <th className="py-2 pr-4 font-medium">Check-out</th>
          <th className="py-2 pr-4 font-medium">Hours</th>
          <th className="py-2 pr-4 font-medium">Location</th>
        </tr>
      </thead>
      <tbody>
        {records.map((r) => (
          <tr key={r._id} className="border-b border-border last:border-0">
            {showStudent && (
              <td className="py-2 pr-4 text-ink-700">
                {typeof r.studentId === "object" ? r.studentId.name : "—"}
              </td>
            )}
            <td className="py-2 pr-4 text-ink-700">{format(new Date(r.checkIn.at), "MMM d, h:mm a")}</td>
            <td className="py-2 pr-4 text-ink-700">
              {r.checkOut ? format(new Date(r.checkOut.at), "MMM d, h:mm a") : "—"}
            </td>
            <td className="py-2 pr-4 text-ink-700">{r.hoursLogged ?? "—"}</td>
            <td className="py-2 pr-4">
              {r.flagged ? <Badge tone="warning">Outside geofence</Badge> : <Badge tone="success">Verified</Badge>}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}