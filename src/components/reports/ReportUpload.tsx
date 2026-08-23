import { useState } from "react";
import { Upload, Loader2 } from "lucide-react";
import { Button } from "../ui/Button";
import { Field, Input } from "../ui/Field";
import { useApi } from "../../lib/api";

export function ReportUpload({ onSubmitted }: { onSubmitted?: () => void }) {
  const api = useApi();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      setError("Attach a file before submitting.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const uploadData = await api<{ url: string; fileName: string }>("/reports/upload", {
        method: "POST",
        body: formData,
      });

      await api("/reports", {
        method: "POST",
        body: JSON.stringify({
          title,
          description,
          fileUrl: uploadData.url,
          fileName: uploadData.fileName,
        }),
      });

      setTitle("");
      setDescription("");
      setFile(null);
      onSubmitted?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="border border-border rounded bg-surface p-4 space-y-3">
      <Field label="Title">
        <Input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={200} />
      </Field>
      <Field label="Notes (optional)">
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          className="w-full px-3 py-2 rounded border border-border bg-surface text-sm text-ink-900 focus:outline-none focus:ring-1 focus:ring-primary-400"
        />
      </Field>
      <Field label="File">
        <label className="flex items-center gap-2 border border-dashed border-border rounded px-3 py-2 text-sm text-ink-500 cursor-pointer hover:bg-background">
          <Upload className="h-4 w-4" />
          {file ? file.name : "Choose a file (PDF, DOCX, or image)"}
          <input
            type="file"
            className="hidden"
            accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </label>
      </Field>
      {error && <p className="text-sm text-danger-700">{error}</p>}
      <Button type="submit" loading={busy}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        Submit report
      </Button>
    </form>
  );
}