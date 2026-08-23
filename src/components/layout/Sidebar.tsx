import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Building2,
  ClipboardList,
  CalendarCheck,
  Megaphone,
  UserPlus,
  FileText,
  GraduationCap,
} from "lucide-react";
import { Role } from "../../lib/roles";
import { useAppUser } from "../../lib/app-user";

type NavItem = { label: string; href: string; icon: React.ComponentType<{ className?: string }> };

const NAV: Record<Role, NavItem[]> = {
  admin: [
    { label: "Overview", href: "/admin", icon: LayoutDashboard },
    { label: "Professors", href: "/admin/professors", icon: Users },
    { label: "Students", href: "/admin/students", icon: GraduationCap },
    { label: "Sites", href: "/admin/sites", icon: Building2 },
    { label: "All users", href: "/admin/users", icon: ClipboardList },
  ],
  professor: [
    { label: "Overview", href: "/professor", icon: LayoutDashboard },
    { label: "My students", href: "/professor/students", icon: GraduationCap },
    { label: "Practicum sites", href: "/professor/sites", icon: Building2 },
    { label: "Invite student", href: "/professor/invite", icon: UserPlus },
    { label: "Reports", href: "/professor/reports", icon: FileText },
    { label: "Announcements", href: "/professor/announcements", icon: Megaphone },
  ],
  student: [
    { label: "Overview", href: "/student", icon: LayoutDashboard },
    { label: "Attendance", href: "/student/attendance", icon: CalendarCheck },
    { label: "Reports", href: "/student/reports", icon: FileText },
    { label: "Announcements", href: "/student/announcements", icon: Megaphone },
  ],
  supervisor: [
    { label: "Overview", href: "/supervisor", icon: LayoutDashboard },
    { label: "Attendance log", href: "/supervisor/attendance", icon: CalendarCheck },
    { label: "Evaluations", href: "/supervisor/evaluations", icon: ClipboardList },
  ],
};

export function Sidebar() {
  const { user } = useAppUser();
  const location = useLocation();
  if (!user) return null;
  const items = NAV[user.role];

  return (
    <aside className="w-56 shrink-0 border-r border-border bg-surface h-screen sticky top-0 flex flex-col">
      <div className="px-4 py-4 border-b border-border">
        <p className="text-sm font-semibold text-ink-900">Practicum Portal</p>
        <p className="text-xs text-ink-500 mt-0.5">{user.name}</p>
      </div>
      <nav className="flex-1 px-2 py-3 space-y-0.5">
        {items.map((item) => {
          const active = location.pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              to={item.href}
              className={`flex items-center gap-2.5 px-2.5 py-2 rounded text-sm ${
                active ? "bg-primary-50 text-primary-700 font-medium" : "text-ink-700 hover:bg-background"
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
