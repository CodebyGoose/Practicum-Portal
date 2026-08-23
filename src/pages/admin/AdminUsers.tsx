import { useEffect, useState } from "react";
import { Badge } from "../../components/ui/Badge";
import { EmptyState } from "../../components/ui/EmptyState";
import { ClipboardList } from "lucide-react";
import { useApi } from "../../lib/api";

type User = { _id: string; name: string; email: string; role: string; status: string };

export function AdminUsers() {
  const api = useApi();
  const [users, setUsers] = useState<User[]>([]);

  useEffect(() => {
    void api<{ users: User[] }>("/users").then((d) => setUsers(d.users ?? []));
  }, [api]);

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-medium text-ink-900">All users</h2>
      {users.length === 0 ? (
        <EmptyState icon={ClipboardList} title="No users yet" />
      ) : (
        <table className="w-full text-sm border border-border rounded bg-surface">
          <thead>
            <tr className="text-left text-ink-500 border-b border-border">
              <th className="py-2 px-4 font-medium">Name</th>
              <th className="py-2 px-4 font-medium">Email</th>
              <th className="py-2 px-4 font-medium">Role</th>
              <th className="py-2 px-4 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u._id} className="border-b border-border last:border-0">
                <td className="py-2 px-4 text-ink-700">{u.name}</td>
                <td className="py-2 px-4 text-ink-700">{u.email}</td>
                <td className="py-2 px-4">
                  <Badge tone="primary">{u.role}</Badge>
                </td>
                <td className="py-2 px-4">
                  <Badge tone={u.status === "active" ? "success" : "danger"}>{u.status}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}