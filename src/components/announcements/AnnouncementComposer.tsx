import { useState } from "react";
import { Button } from "../ui/Button";
import { Field, Input } from "../ui/Field";
import { useApi } from "../../lib/api";

export function AnnouncementComposer({ onPosted }: { onPosted?: () => void }) {
  const api = useApi();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api("/announcements", {
        method: "POST",
        body: JSON.stringify({ title, body }),
      });
      setTitle("");
      setBody("");
      onPosted?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="border border-border rounded bg-surface p-4 space-y-3">
      <Field label="Title">
        <Input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={160} />
      </Field>
      <Field label="Message">
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={4}
          required
          className="w-full px-3 py-2 rounded border border-border bg-surface text-sm text-ink-900 focus:outline-none focus:ring-1 focus:ring-primary-400"
        />
      </Field>
      {error && <p className="text-sm text-danger-700">{error}</p>}
      <Button type="submit" loading={busy}>
        Post announcement
      </Button>
    </form>
  );
}