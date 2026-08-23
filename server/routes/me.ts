import { Router } from "express";
import { getAuth, clerkClient } from "@clerk/express";
import { db, users, invitations, formatDoc, type UserRole } from "../db";
import { eq, count, sql } from "drizzle-orm";

const router = Router();

/**
 * GET /api/me — returns the linked app user for the signed-in Clerk
 * account, or automatically provisions them from pending invitations or admin bootstrap.
 */
router.get("/", async (req, res, next) => {
  try {
    const { userId } = getAuth(req);
    if (!userId) {
      res.json({ user: null });
      return;
    }

    let [user] = await db.select().from(users).where(eq(users.clerkId, userId)).limit(1);

    // If user record doesn't exist yet in database, provision automatically
    if (!user) {
      const clerkUser = await clerkClient.users.getUser(userId);
      const email = clerkUser.emailAddresses[0]?.emailAddress?.toLowerCase() ?? "";
      const name =
        [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ").trim() ||
        clerkUser.username ||
        email.split("@")[0] ||
        "User";

      // 1. Check if there is a matching invitation for this email
      const [invitation] = await db
        .select()
        .from(invitations)
        .where(eq(invitations.email, email))
        .limit(1);

      if (invitation) {
        // Auto-provision user from invitation
        const [createdUser] = await db
          .insert(users)
          .values({
            clerkId: userId,
            email,
            name,
            role: invitation.role,
            status: "active",
            professorId: invitation.professorId || null,
            siteId: invitation.siteId || null,
            canInviteStudents: invitation.role === "professor",
          })
          .onConflictDoUpdate({
            target: users.clerkId,
            set: {
              email,
              name,
              role: invitation.role,
              status: "active",
              professorId: invitation.professorId || null,
              siteId: invitation.siteId || null,
              updatedAt: sql`now()`,
            },
          })
          .returning();

        // Mark invitation as accepted
        await db
          .update(invitations)
          .set({ status: "accepted", updatedAt: sql`now()` })
          .where(eq(invitations.id, invitation.id));

        user = createdUser;
      } else {
        // 2. Check if this is the very first user in the database -> make Admin
        const [totalUsersRes] = await db.select({ total: count() }).from(users);
        const isFirstUser = (totalUsersRes?.total ?? 0) === 0;

        if (isFirstUser) {
          const [createdAdmin] = await db
            .insert(users)
            .values({
              clerkId: userId,
              email,
              name: name || "Administrator",
              role: "admin",
              status: "active",
              canInviteStudents: true,
            })
            .returning();

          user = createdAdmin;
        } else {
          // 3. Check Clerk public metadata
          const meta = clerkUser.publicMetadata?.practicumPortal as
            | { role?: UserRole; name?: string; professorId?: string; siteId?: string }
            | undefined;

          if (meta?.role) {
            const [createdFromMeta] = await db
              .insert(users)
              .values({
                clerkId: userId,
                email,
                name: meta.name || name,
                role: meta.role,
                status: "active",
                professorId: meta.professorId || null,
                siteId: meta.siteId || null,
                canInviteStudents: meta.role === "professor",
              })
              .returning();

            user = createdFromMeta;
          }
        }
      }
    }

    res.json({ user: user ? formatDoc(user) : null });
  } catch (err) {
    next(err);
  }
});

export default router;