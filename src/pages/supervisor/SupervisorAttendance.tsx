import { useEffect, useState } from "react";
import { AttendanceTable } from "../../components/attendance/AttendanceTable";
import { useApi } from "../../lib/api";

type Row = {
  _id: string;
  studentId?: { name: string; email: string } | string;
  checkIn: { at: string; withinFence: boolean; distanceFromSiteMeters: number };
  checkOut?: { at: string; withinFence: boolean; distanceFromSiteMeters: number };
  hoursLogged?: number;
  flagged: boolean;
};

export function SupervisorAttendance() {
  const api = useApi();
  const [records, setRecords] = useState<Row[]>([]);

  useEffect(() => {
    void api<{ records: Row[] }>("/attendance").then((d) => setRecords(d.records ?? []));
  }, [api]);

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-medium text-ink-900">Attendance log</h2>
      <div className="border border-border rounded bg-surface p-4">
        <AttendanceTable records={records} showStudent />
      </div>
    </div>
  );
}