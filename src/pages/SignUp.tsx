import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { SignUp, useAuth } from "@clerk/react";
import { useAppUser } from "../lib/app-user";
import { homePathForRole } from "../lib/roles";
import { Splash } from "../App";

export function SignUpPage() {
  const { isLoaded, isSignedIn } = useAuth();
  const { user } = useAppUser();
  const navigate = useNavigate();

  useEffect(() => {
    if (isSignedIn && user) navigate(homePathForRole(user.role), { replace: true });
  }, [isSignedIn, user, navigate]);

  if (!isLoaded) return <Splash />;
  if (isSignedIn && user) return null;

  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-background px-6">
      <div className="max-w-sm w-full text-center mb-4">
        <p className="text-sm text-ink-500 px-6">
          Sign-up is invitation-only. Use the link sent to your email by your administrator or
          professor.
        </p>
      </div>
      <SignUp
        routing="path"
        path="/sign-up"
        fallbackRedirectUrl="/"
        appearance={{ elements: { card: "shadow-sm border border-border" } }}
      />
    </main>
  );
}