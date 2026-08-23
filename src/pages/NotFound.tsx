import { Link } from "react-router-dom";

export function NotFound() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-6">
      <p className="text-2xl font-semibold text-ink-900">Page not found</p>
      <Link to="/" className="mt-4 text-sm text-primary-500 hover:text-primary-600">
        Back to home
      </Link>
    </main>
  );
}