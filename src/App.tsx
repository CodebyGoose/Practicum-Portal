import { useEffect } from "react";
import { Navigate, Outlet, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { useAuth, SignOutButton } from "@clerk/react";
import { AppUserProvider, useAppUser } from "./lib/app-user";
import { homePathForRole, Role } from "./lib/roles";
import { AppShell } from "./components/layout/AppShell";
import { Landing } from "./pages/Landing";
import { SignInPage } from "./pages/SignIn";
import { SignUpPage } from "./pages/SignUp";
import { NotFound } from "./pages/NotFound";
import { AdminOverview } from "./pages/admin/AdminOverview";
import { AdminProfessors } from "./pages/admin/AdminProfessors";
import { AdminStudents } from "./pages/admin/AdminStudents";
import { AdminSites } from "./pages/admin/AdminSites";
import { AdminUsers } from "./pages/admin/AdminUsers";
import { ProfessorOverview } from "./pages/professor/ProfessorOverview";
import { ProfessorStudents } from "./pages/professor/ProfessorStudents";
import { ProfessorInvite } from "./pages/professor/ProfessorInvite";
import { ProfessorReports } from "./pages/professor/ProfessorReports";
import { ProfessorAnnouncements } from "./pages/professor/ProfessorAnnouncements";
import { StudentOverview } from "./pages/student/StudentOverview";
import { StudentAttendance } from "./pages/student/StudentAttendance";
import { StudentReports } from "./pages/student/StudentReports";
import { StudentAnnouncements } from "./pages/student/StudentAnnouncements";
import { SupervisorOverview } from "./pages/supervisor/SupervisorOverview";
import { SupervisorAttendance } from "./pages/supervisor/SupervisorAttendance";
import { SupervisorEvaluations } from "./pages/supervisor/SupervisorEvaluations";

export function Splash({ message = "Loading…" }: { message?: string }) {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-sm text-ink-500">{message}</p>
    </div>
  );
}

/**
 * Signed-in user whose account record is missing (webhook still pending
 * or the account has no invitation metadata). Prevent access rather than
 * silently allowing an unknown role in.
 */
function AccountNotReady() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6">
      <p className="text-lg font-semibold text-ink-900">Account not ready</p>
      <p className="mt-2 text-sm text-ink-500 max-w-sm text-center">
        Your account couldn't be linked to an invitation. Contact your administrator or professor, then
        sign out and try again.
      </p>
      <div className="mt-6">
        <SignOutButton redirectUrl="/" />
      </div>
    </div>
  );
}

/**
 * Route guard used by every role area. Verifies the Clerk session, the
 * linked MongoDB user record, and that the role matches before rendering
 * the shared shell with the page.
 */
function RequireRole({ role, title, compact = false }: { role: Role; title: string; compact?: boolean }) {
  const { isLoaded, isSignedIn } = useAuth();
  const { user, status } = useAppUser();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      navigate("/sign-in", { replace: true, state: { from: location.pathname } });
    }
  }, [isLoaded, isSignedIn, navigate, location.pathname]);

  if (!isLoaded || status === "loading") return <Splash />;
  if (!isSignedIn) return <Navigate to="/sign-in" replace />;
  if (status === "missing") return <AccountNotReady />;
  if (!user) return <AccountNotReady />;
  if (user.role !== role) return <Navigate to={homePathForRole(user.role)} replace />;

  return (
    <AppShell title={title} compact={compact}>
      <Outlet />
    </AppShell>
  );
}

export default function App() {
  return (
    <AppUserProvider>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/sign-in/*" element={<SignInPage />} />
        <Route path="/sign-up/*" element={<SignUpPage />} />

        <Route element={<RequireRole role="admin" title="Admin" />}>
          <Route path="/admin" element={<AdminOverview />} />
          <Route path="/admin/professors" element={<AdminProfessors />} />
          <Route path="/admin/students" element={<AdminStudents />} />
          <Route path="/admin/sites" element={<AdminSites />} />
          <Route path="/admin/users" element={<AdminUsers />} />
        </Route>

        <Route element={<RequireRole role="professor" title="Professor" />}>
          <Route path="/professor" element={<ProfessorOverview />} />
          <Route path="/professor/students" element={<ProfessorStudents />} />
          <Route path="/professor/sites" element={<AdminSites />} />
          <Route path="/professor/invite" element={<ProfessorInvite />} />
          <Route path="/professor/reports" element={<ProfessorReports />} />
          <Route path="/professor/announcements" element={<ProfessorAnnouncements />} />
        </Route>

        <Route element={<RequireRole role="student" title="Student" compact />}>
          <Route path="/student" element={<StudentOverview />} />
          <Route path="/student/attendance" element={<StudentAttendance />} />
          <Route path="/student/reports" element={<StudentReports />} />
          <Route path="/student/announcements" element={<StudentAnnouncements />} />
        </Route>

        <Route element={<RequireRole role="supervisor" title="Supervisor" />}>
          <Route path="/supervisor" element={<SupervisorOverview />} />
          <Route path="/supervisor/attendance" element={<SupervisorAttendance />} />
          <Route path="/supervisor/evaluations" element={<SupervisorEvaluations />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </AppUserProvider>
  );
}
