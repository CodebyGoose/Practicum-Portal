import { useCallback } from "react";
import { useAuth } from "@clerk/react";

type ApiError = { error?: string | { formErrors?: string[] } };

/**
 * Returns a small fetch wrapper that automatically attaches the Clerk
 * session token as a Bearer header and JSON-encodes bodies. All calls
 * are relative to /api, which Vite proxies to Express in dev and Vercel
 * routes to the serverless function in production.
 */
export function useApi() {
  const { getToken } = useAuth();

  return useCallback(
    async <T,>(path: string, options: RequestInit = {}): Promise<T> => {
      const token = await getToken();
      const isFormData = options.body instanceof FormData;
      const headers = new Headers(options.headers);
      if (options.body && !isFormData) headers.set("Content-Type", "application/json");
      if (token) headers.set("Authorization", `Bearer ${token}`);

      const res = await fetch(`/api${path}`, { ...options, headers });

      if (!res.ok) {
        let message = `Request failed (${res.status})`;
        try {
          const data = (await res.json()) as ApiError;
          if (typeof data.error === "string") {
            message = data.error;
          } else if (data.error?.formErrors?.length) {
            message = data.error.formErrors.join(", ");
          }
        } catch {
          // Non-JSON error body — keep the generic message.
        }
        throw new Error(message);
      }

      return (await res.json()) as T;
    },
    [getToken]
  );
}
