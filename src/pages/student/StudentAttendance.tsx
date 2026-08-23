import { useEffect, useState } from "react";
import { Building2 } from "lucide-react";
import { CheckInMap } from "../../components/attendance/CheckInMap";
import { AttendanceTable } from "../../components/attendance/AttendanceTable";
import { EmptyState } from "../../components/ui/EmptyState";
import { useApi } from "../../lib/api";

type Site = { name: string; lat: number; lng: number; radiusMeters: number };
type OpenSession = { checkIn: { at: string } } | null;
type AttendanceRecord = {
  _id: string;
  checkIn: { at: string; withinFence: boolean; distanceFromSiteMeters: number };
  checkOut?: { at: string; withinFence: boolean; distanceFromSiteMeters: number };
  hoursLogged?: number;
  flagged: boolean;
};

export function StudentAttendance() {
  const api = useApi();
  const [site, setSite] = useState<Site | null>(null);
  const [openSession, setOpenSession] = useState<OpenSession>(null);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);

  async function load() {
    const data = await api<{ records: AttendanceRecord[]; site: Site | null; openSession: OpenSession }>(
      "/attendance?limit=30"
    );
    setRecords(data.records ?? []);
    setSite(data.site ?? null);
    setOpenSession(data.openSession ?? null);
  }

  useEffect(() => {
    void load();
  }, [api]);

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-medium text-ink-900">Attendance</h2>

      {site ? (
        <CheckInMap site={site} openSession={openSession} onChanged={() => void load()} />
      ) : (
        <EmptyState
          icon={Building2}
          title="No site assigned"
          description="Your professor needs to assign a practicum site before you can check in."
        />
      )}

      <div>
        <h3 className="text-sm font-medium text-ink-900 mb-2">History</h3>
        <AttendanceTable records={records} />
      </div>
    </div>
  );
}