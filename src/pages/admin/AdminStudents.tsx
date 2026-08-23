import { useEffect, useState } from "react";
import { GraduationCap, User, Check, AlertCircle } from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { EmptyState } from "../../components/ui/EmptyState";
import { useApi } from "../../lib/api";

type Student = {
  _id: string;
  name: string;
  email: string;
  role: string;
  status: "active" | "suspended";
  professorId?: string | null;
  siteId?: string | null;
  createdAt?: string;
};

type Professor = { _id: string; name: string };
type Site = { _id: string; name: string; radiusMeters: number };

export function AdminStudents() {
  const api = useApi();
  const [students, setStudents] = useState<Student[]>([]);
  const [professors, setProfessors] = useState<Record<string, string>>({});
  const [sites, setSites] = useState<Site[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [notification, setNotification] = useState<{ id: string; message: string; type: "success" | "error" } | null>(null);

  async function load() {
    try {
      const [studentsData, profsData, sitesData] = await Promise.all([
        api<{ users: Student[] }>("/users?role=student"),
        api<{ users: Professor[] }>("/users?role=professor"),
        api<{ sites: Site[] }>("/sites"),
      ]);

      setStudents(studentsData.users ?? []);
      setSites(sitesData.sites ?? []);

      const profMap: Record<string, string> = {};
      for (const p of profsData.users ?? []) {
        profMap[p._id] = p.name;
      }
      setProfessors(profMap);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [api]);

  async function updateStudentSite(studentId: string, siteId: string) {
    setUpdatingId(studentId);
    setNotification(null);
    try {
      await api("/users", {
        method: "PATCH",
        body: JSON.stringify({
          userId: studentId,
          siteId: siteId || null,
        }),
      });

      setStudents((prev) =>
        prev.map((s) => (s._id === studentId ? { ...s, siteId: siteId || null } : s))
      );

      const assignedSite = sites.find((st) => st._id === siteId);
      setNotification({
        id: studentId,
        message: assignedSite ? `Assigned to ${assignedSite.name}` : "Unassigned site",
        type: "success",
      });
    } catch (err) {
      setNotification({
        id: studentId,
        message: err instanceof Error ? err.message : "Failed to update site",
        type: "error",
      });
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-medium text-ink-900">Students</h2>
        <p className="text-sm text-ink-500 mt-0.5">
          Overview of all enrolled students, their assigned professors, and practicum site assignment.
        </p>
      </div>

      {loading ? (
        <p className="text-sm text-ink-500">Loading students...</p>
      ) : students.length === 0 ? (
        <EmptyState
          icon={GraduationCap}
          title="No students yet"
          description="When professors invite students and they sign up, they will appear here."
        />
      ) : (
        <div className="overflow-x-auto border border-border rounded bg-surface">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-ink-500 border-b border-border bg-background/50">
                <th className="py-2.5 px-4 font-medium">Student Name</th>
                <th className="py-2.5 px-4 font-medium">Email</th>
                <th className="py-2.5 px-4 font-medium">Assigned Professor</th>
                <th className="py-2.5 px-4 font-medium">Practicum Site</th>
                <th className="py-2.5 px-4 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {students.map((s) => (
                <tr key={s._id} className="border-b border-border last:border-0 hover:bg-background/30">
                  <td className="py-3 px-4 font-medium text-ink-900 flex items-center gap-2">
                    <GraduationCap className="h-4 w-4 text-ink-400" />
                    {s.name}
                  </td>
                  <td className="py-3 px-4 text-ink-700">{s.email}</td>
                  <td className="py-3 px-4 text-ink-700">
                    {s.professorId && professors[s.professorId] ? (
                      <span className="flex items-center gap-1.5 font-medium">
                        <User className="h-3.5 w-3.5 text-ink-400" />
                        {professors[s.professorId]}
                      </span>
                    ) : (
                      <span className="text-ink-400 italic">Unassigned</span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <select
                        value={s.siteId ?? ""}
                        onChange={(e) => updateStudentSite(s._id, e.target.value)}
                        disabled={updatingId === s._id}
                        className="text-xs px-2.5 py-1.5 rounded border border-border bg-surface text-ink-800 focus:border-primary-500 focus:outline-none max-w-xs font-medium cursor-pointer"
                      >
                        <option value="">-- No Site Assigned (Assign Later) --</option>
                        {sites.map((site) => (
                          <option key={site._id} value={site._id}>
                            {site.name} ({site.radiusMeters}m radius)
                          </option>
                        ))}
                      </select>

                      {updatingId === s._id && (
                        <span className="text-xs text-ink-400 animate-pulse">Saving...</span>
                      )}

                      {notification?.id === s._id && (
                        <span
                          className={`text-xs flex items-center gap-1 font-medium ${
                            notification.type === "success" ? "text-success-700" : "text-danger-700"
                          }`}
                        >
                          {notification.type === "success" ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            <AlertCircle className="h-3.5 w-3.5" />
                          )}
                          {notification.message}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <Badge tone={s.status === "active" ? "success" : "danger"}>{s.status}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
