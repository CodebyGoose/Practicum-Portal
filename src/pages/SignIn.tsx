import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { SignIn, useAuth } from "@clerk/react";
import { useAppUser } from "../lib/app-user";
import { homePathForRole } from "../lib/roles";
import { Splash } from "../App";

export function SignInPage() {
  const { isLoaded, isSignedIn } = useAuth();
  const { user } = useAppUser();
  const navigate = useNavigate();

  useEffect(() => {
    if (isSignedIn && user) navigate(homePathForRole(user.role), { replace: true });
  }, [isSignedIn, user, navigate]);

  if (!isLoaded) return <Splash />;
  if (isSignedIn && user) return null;

  return (
    <main className="min-h-screen flex items-center justify-center bg-background px-6">
      <SignIn
        routing="path"
        path="/sign-in"
        fallbackRedirectUrl="/"
        appearance={{ elements: { card: "shadow-sm border border-border" } }}
      />
    </main>
  );
}