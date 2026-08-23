import { useEffect, useState } from "react";
import { UserPlus } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Field, Input } from "../../components/ui/Field";
import { useApi } from "../../lib/api";

type Site = { _id: string; name: string };

export function ProfessorInvite() {
  const api = useApi();
  const [sites, setSites] = useState<Site[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [siteId, setSiteId] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    void api<{ sites: Site[] }>("/sites").then((d) => setSites(d.sites ?? []));
  }, [api]);

  async function invite(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      await api("/invitations", {
        method: "POST",
        body: JSON.stringify({ role: "student", name, email, siteId: siteId || undefined }),
      });
      setMessage({ type: "success", text: `Invitation sent to ${email}.` });
      setName("");
      setEmail("");
      setSiteId("");
    } catch (err) {
      setMessage({ type: "error", text: err instanceof Error ? err.message : "Something went wrong" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4 max-w-md">
      <div>
        <h2 className="text-lg font-medium text-ink-900">Invite a student</h2>
        <p className="text-sm text-ink-500 mt-0.5">
          The student will only ever be able to join under you — the invitation permanently ties their account
          to your roster.
        </p>
      </div>
      <form onSubmit={invite} className="border border-border rounded bg-surface p-4 space-y-3">
        <Field label="Student name">
          <Input value={name} onChange={(e) => setName(e.target.value)} required />
        </Field>
        <Field label="Student email">
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </Field>
        <Field label="Practicum site (optional)">
          <select
            value={siteId}
            onChange={(e) => setSiteId(e.target.value)}
            className="w-full px-3 py-2 rounded border border-border bg-surface text-sm text-ink-900"
          >
            <option value="">Assign later</option>
            {sites.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name}
              </option>
            ))}
          </select>
        </Field>
        {message && (
          <p className={`text-sm ${message.type === "success" ? "text-success-700" : "text-danger-700"}`}>
            {message.text}
          </p>
        )}
        <Button type="submit" loading={busy}>
          <UserPlus className="h-4 w-4" /> Send invitation
        </Button>
      </form>
    </div>
  );
}