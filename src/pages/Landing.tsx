import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@clerk/react";
import { useAppUser } from "../lib/app-user";
import { homePathForRole } from "../lib/roles";
import { Splash } from "../App";

export function Landing() {
  const { isLoaded, isSignedIn } = useAuth();
  const { user, status } = useAppUser();
  const navigate = useNavigate();

  // Signed-in users with a known role are routed straight to their dashboard.
  useEffect(() => {
    if (isLoaded && isSignedIn && user) {
      navigate(homePathForRole(user.role), { replace: true });
    }
  }, [isLoaded, isSignedIn, user, navigate]);

  if (!isLoaded || status === "loading") return <Splash />;
  if (isSignedIn && user) return <Splash message="Redirecting…" />;

  return (
    <main className="min-h-screen flex items-center justify-center px-6">
      <div className="max-w-sm w-full text-center">
        <h1 className="text-xl font-medium text-ink-900">Practicum Portal</h1>
        <p className="mt-2 text-sm text-ink-500">
          Sign in to view your attendance, reports, and announcements.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            to="/sign-in"
            className="px-4 py-2 rounded bg-primary-500 text-white text-sm hover:bg-primary-600"
          >
            Sign in
          </Link>
          <Link
            to="/sign-up"
            className="px-4 py-2 rounded border border-border text-sm text-ink-700 hover:bg-surface"
          >
            Accept invitation
          </Link>
        </div>
      </div>
    </main>
  );
}