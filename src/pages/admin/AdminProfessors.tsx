import { useEffect, useState } from "react";
import { UserPlus, Users, Mail, CheckCircle2, Clock } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Field, Input } from "../../components/ui/Field";
import { Badge } from "../../components/ui/Badge";
import { EmptyState } from "../../components/ui/EmptyState";
import { useApi } from "../../lib/api";

type Professor = {
  _id: string;
  name: string;
  email: string;
  canInviteStudents: boolean;
  status: "active" | "suspended";
};

type Invitation = {
  _id: string;
  email: string;
  role: string;
  status: "pending" | "accepted" | "revoked";
  createdAt: string;
};

export function AdminProfessors() {
  const api = useApi();
  const [professors, setProfessors] = useState<Professor[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function load() {
    try {
      const [usersData, invitesData] = await Promise.all([
        api<{ users: Professor[] }>("/users?role=professor"),
        api<{ invitations: Invitation[] }>("/invitations"),
      ]);
      setProfessors(usersData.users ?? []);
      setInvitations((invitesData.invitations ?? []).filter((inv) => inv.role === "professor"));
    } catch (err) {
      console.error(err);
    }
  }

  useEffect(() => {
    void load();
  }, [api]);

  async function invite(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      await api("/invitations", {
        method: "POST",
        body: JSON.stringify({ role: "professor", name, email }),
      });
      setSuccess(`Invitation sent successfully to ${email}!`);
      setName("");
      setEmail("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send invitation.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleInviteRights(professor: Professor) {
    await api("/users", {
      method: "PATCH",
      body: JSON.stringify({ userId: professor._id, canInviteStudents: !professor.canInviteStudents }),
    });
    await load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-medium text-ink-900">Professors</h2>
        <p className="text-sm text-ink-500 mt-0.5">
          Invite professors via email and grant them the ability to invite and oversee students.
        </p>
      </div>

      <form onSubmit={invite} className="border border-border rounded bg-surface p-4 flex flex-wrap items-end gap-3">
        <div className="flex-1 min-w-[180px]">
          <Field label="Professor Name">
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Dr. Jane Smith" required />
          </Field>
        </div>
        <div className="flex-1 min-w-[220px]">
          <Field label="Email Address">
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="professor@university.edu"
              required
            />
          </Field>
        </div>
        <Button type="submit" loading={busy}>
          <UserPlus className="h-4 w-4" /> Send Invite
        </Button>
      </form>

      {success && (
        <p className="text-sm text-success-700 bg-success-50 border border-success-200 rounded p-3 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {success}
        </p>
      )}

      {error && (
        <p className="text-sm text-danger-700 bg-danger-50 border border-danger-200 rounded p-3">{error}</p>
      )}

      {/* Active Professors Table */}
      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-ink-900 flex items-center gap-2">
          <Users className="h-4 w-4 text-ink-500" /> Active Professors ({professors.length})
        </h3>
        {professors.length === 0 ? (
          <EmptyState icon={Users} title="No active professors yet" description="Invited professors will appear here once they accept their invitation." />
        ) : (
          <div className="overflow-x-auto border border-border rounded bg-surface">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-ink-500 border-b border-border bg-background/50">
                  <th className="py-2.5 px-4 font-medium">Name</th>
                  <th className="py-2.5 px-4 font-medium">Email</th>
                  <th className="py-2.5 px-4 font-medium">Invite Rights</th>
                  <th className="py-2.5 px-4 font-medium">Status</th>
                  <th className="py-2.5 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {professors.map((p) => (
                  <tr key={p._id} className="border-b border-border last:border-0 hover:bg-background/30">
                    <td className="py-2.5 px-4 font-medium text-ink-900">{p.name}</td>
                    <td className="py-2.5 px-4 text-ink-700">{p.email}</td>
                    <td className="py-2.5 px-4">
                      {p.canInviteStudents ? (
                        <Badge tone="success">Can Invite Students</Badge>
                      ) : (
                        <Badge tone="warning">No Invite Rights</Badge>
                      )}
                    </td>
                    <td className="py-2.5 px-4">
                      <Badge tone={p.status === "active" ? "success" : "danger"}>{p.status}</Badge>
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        onClick={() => toggleInviteRights(p)}
                        className="text-xs border border-border rounded px-2.5 py-1 text-ink-700 hover:bg-background font-medium"
                      >
                        {p.canInviteStudents ? "Revoke Rights" : "Grant Rights"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pending Invitations Section */}
      {invitations.length > 0 && (
        <div className="space-y-2 pt-4">
          <h3 className="text-sm font-semibold text-ink-900 flex items-center gap-2">
            <Clock className="h-4 w-4 text-ink-500" /> Pending Invitations ({invitations.filter((i) => i.status === "pending").length})
          </h3>
          <div className="overflow-x-auto border border-border rounded bg-surface">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-ink-500 border-b border-border bg-background/50">
                  <th className="py-2 px-4 font-medium">Invited Email</th>
                  <th className="py-2 px-4 font-medium">Role</th>
                  <th className="py-2 px-4 font-medium">Status</th>
                  <th className="py-2 px-4 font-medium">Date Sent</th>
                </tr>
              </thead>
              <tbody>
                {invitations.map((inv) => (
                  <tr key={inv._id} className="border-b border-border last:border-0">
                    <td className="py-2.5 px-4 text-ink-700 flex items-center gap-2">
                      <Mail className="h-3.5 w-3.5 text-ink-400" />
                      {inv.email}
                    </td>
                    <td className="py-2.5 px-4 text-ink-700 capitalize">{inv.role}</td>
                    <td className="py-2.5 px-4">
                      <Badge tone={inv.status === "accepted" ? "success" : "warning"}>{inv.status}</Badge>
                    </td>
                    <td className="py-2.5 px-4 text-xs text-ink-500">
                      {new Date(inv.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}