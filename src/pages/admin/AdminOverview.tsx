import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Users, Building2, GraduationCap, TriangleAlert, ArrowRight } from "lucide-react";
import { useApi } from "../../lib/api";
import { Badge } from "../../components/ui/Badge";

type AdminOverviewData = { professors: number; students: number; sites: number; flagged: number };
type RecentStudent = { _id: string; name: string; email: string; status: "active" | "suspended" };

export function AdminOverview() {
  const api = useApi();
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [recentStudents, setRecentStudents] = useState<RecentStudent[]>([]);

  useEffect(() => {
    void api<{ overview: AdminOverviewData }>("/overview").then((d) => setOverview(d.overview));
    void api<{ users: RecentStudent[] }>("/users?role=student").then((d) => setRecentStudents((d.users ?? []).slice(0, 5)));
  }, [api]);

  const stats = overview
    ? [
        { label: "Professors", value: overview.professors, icon: Users, href: "/admin/professors" },
        { label: "Students", value: overview.students, icon: GraduationCap, href: "/admin/students" },
        { label: "Practicum Sites", value: overview.sites, icon: Building2, href: "/admin/sites" },
        { label: "Flagged Attendance", value: overview.flagged, icon: TriangleAlert, href: "/admin/users" },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-medium text-ink-900">Admin Dashboard</h2>
        <p className="text-sm text-ink-500 mt-0.5">Welcome back. Overview of your practicum portal activity.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {stats.map((s) => (
          <Link
            to={s.href}
            key={s.label}
            className="border border-border rounded bg-surface p-4 hover:border-ink-400 transition"
          >
            <div className="flex items-center justify-between">
              <s.icon className="h-5 w-5 text-primary-500" />
              <ArrowRight className="h-3.5 w-3.5 text-ink-300" />
            </div>
            <p className="text-2xl font-semibold text-ink-900 mt-3">{s.value}</p>
            <p className="text-xs text-ink-500 mt-0.5">{s.label}</p>
          </Link>
        ))}
      </div>

      {/* Quick Students Section */}
      <div className="border border-border rounded bg-surface p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-ink-900 flex items-center gap-2">
            <GraduationCap className="h-4 w-4 text-ink-500" /> Recent Students
          </h3>
          <Link to="/admin/students" className="text-xs font-medium text-primary-500 hover:text-primary-700">
            View all students →
          </Link>
        </div>

        {recentStudents.length === 0 ? (
          <p className="text-xs text-ink-400 py-3">No students registered yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-ink-500 border-b border-border bg-background/30 text-xs">
                  <th className="py-2 px-3 font-medium">Name</th>
                  <th className="py-2 px-3 font-medium">Email</th>
                  <th className="py-2 px-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {recentStudents.map((st) => (
                  <tr key={st._id} className="border-b border-border last:border-0">
                    <td className="py-2 px-3 font-medium text-ink-900">{st.name}</td>
                    <td className="py-2 px-3 text-ink-600 text-xs">{st.email}</td>
                    <td className="py-2 px-3">
                      <Badge tone={st.status === "active" ? "success" : "danger"}>{st.status}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}