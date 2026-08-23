import { Router } from "express";
import { Webhook } from "svix";
import { db, users, invitations, attendance, reports, announcements, type UserRole } from "../db";
import { eq, sql } from "drizzle-orm";

/**
 * Clerk webhook endpoint. Mounted with express.raw() (see app.ts) so svix
 * can verify the raw body signature before we parse it. Provisions PostgreSQL
 * user records from invitation metadata carried through Clerk.
 */
const router = Router();

type ClerkWebhookEvent = {
  type: string;
  data: Record<string, any>;
};

function webhook() {
  const secret = process.env.CLERK_WEBHOOK_SECRET;
  if (!secret) throw new Error("CLERK_WEBHOOK_SECRET is not set.");
  return new Webhook(secret);
}

function nameOf(data: Record<string, any>): string {
  const first = typeof data.first_name === "string" ? data.first_name : "";
  const last = typeof data.last_name === "string" ? data.last_name : "";
  return [first, last].filter(Boolean).join(" ").trim();
}

function emailOf(data: Record<string, any>): string | undefined {
  return data.email_addresses?.[0]?.email_address ?? data.email_address;
}

router.post("/", async (req, res) => {
  let event: ClerkWebhookEvent;
  try {
    event = webhook().verify(req.body as Buffer, req.headers as Record<string, string>) as ClerkWebhookEvent;
  } catch {
    res.status(400).json({ error: "Webhook verification failed." });
    return;
  }

  const { type, data } = event;

  try {
    switch (type) {
      case "user.created": {
        const meta = data.public_metadata?.practicumPortal;
        const role = typeof meta?.role === "string" ? (meta.role as UserRole) : undefined;
        const email = emailOf(data);
        if (role && email) {
          const supervisedSiteIds = Array.isArray(meta.supervisedSiteIds) ? meta.supervisedSiteIds : [];
          const name = meta.name ?? (nameOf(data) || email);

          await db
            .insert(users)
            .values({
              clerkId: data.id,
              email,
              name,
              role,
              professorId: meta.professorId || null,
              siteId: meta.siteId || null,
              supervisedSiteIds,
              canInviteStudents: meta.canInviteStudents === true,
              status: "active",
            })
            .onConflictDoUpdate({
              target: users.clerkId,
              set: {
                email,
                name,
                role,
                professorId: meta.professorId || null,
                siteId: meta.siteId || null,
                supervisedSiteIds,
                canInviteStudents: meta.canInviteStudents === true,
                status: "active",
                updatedAt: sql`now()`,
              },
            });

          await db
            .update(invitations)
            .set({ status: "accepted", updatedAt: sql`now()` })
            .where(eq(invitations.email, email));
        }
        break;
      }
      case "user.updated": {
        const meta = data.public_metadata?.practicumPortal;
        const email = emailOf(data);
        const name = nameOf(data);

        const updateData: Partial<typeof users.$inferInsert> = {
          updatedAt: new Date(),
        };
        if (email) updateData.email = email;
        if (name) updateData.name = name;
        if (meta?.role) updateData.role = meta.role;

        await db.update(users).set(updateData).where(eq(users.clerkId, data.id));
        break;
      }
      case "user.deleted": {
        const [user] = await db.select().from(users).where(eq(users.clerkId, data.id)).limit(1);
        if (user) {
          await db.delete(attendance).where(eq(attendance.studentId, user.id));
          await db.delete(reports).where(eq(reports.studentId, user.id));
          await db.delete(announcements).where(eq(announcements.authorId, user.id));
          await db.delete(users).where(eq(users.id, user.id));
        }
        break;
      }
      case "invitation.accepted": {
        await db
          .update(invitations)
          .set({ status: "accepted", updatedAt: sql`now()` })
          .where(eq(invitations.clerkInvitationId, data.id));
        break;
      }
      default:
        break;
    }
    res.json({ ok: true });
  } catch (err) {
    console.error("Webhook handling failed:", err);
    res.status(500).json({ error: "Webhook handling failed." });
  }
});

export default router;