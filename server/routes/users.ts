import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { db, users, formatDoc, formatDocs, type UserRole, type UserStatus } from "../db";
import { userPatchSchema, firstZodMessage } from "../lib/validations";
import { desc, eq, and } from "drizzle-orm";

const router = Router();

/**
 * GET /api/users?role=professor
 *   - admin: everyone (optionally filtered by role)
 *   - professor: their own students
 *   - other roles: just themselves
 */
router.get("/", requireAuth, async (req, res, next) => {
  try {
    const me = req.appUser!;

    if (me.role === "admin") {
      const roleFilter = typeof req.query.role === "string" ? (req.query.role as UserRole) : undefined;
      const results = roleFilter
        ? await db.select().from(users).where(eq(users.role, roleFilter)).orderBy(desc(users.createdAt))
        : await db.select().from(users).orderBy(desc(users.createdAt));
      res.json({ users: formatDocs(results) });
      return;
    }

    if (me.role === "professor") {
      const results = await db
        .select()
        .from(users)
        .where(and(eq(users.role, "student"), eq(users.professorId, me.id)))
        .orderBy(desc(users.createdAt));
      res.json({ users: formatDocs(results) });
      return;
    }

    res.json({ users: [me] });
  } catch (err) {
    next(err);
  }
});

/** PATCH /api/users — admin or professor updating their assigned student. */
router.patch("/", requireAuth, async (req, res, next) => {
  try {
    const me = req.appUser!;
    const parsed = userPatchSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: firstZodMessage(parsed.error) });
      return;
    }
    const { userId, ...updates } = parsed.data;

    const [targetUser] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!targetUser) {
      res.status(404).json({ error: "User not found." });
      return;
    }

    // Authorization checks
    if (me.role === "professor") {
      if (targetUser.role !== "student" || targetUser.professorId !== me.id) {
        res.status(403).json({ error: "You can only manage practicum sites for your own students." });
        return;
      }
      // Professors can assign/update siteId for their students
      const updateData: Partial<typeof users.$inferInsert> = {
        updatedAt: new Date(),
      };
      if (updates.siteId !== undefined) updateData.siteId = updates.siteId || null;
      if (updates.name !== undefined) updateData.name = updates.name;

      const [updatedUser] = await db
        .update(users)
        .set(updateData)
        .where(eq(users.id, userId))
        .returning();

      res.json({ user: formatDoc(updatedUser) });
      return;
    }

    if (me.role === "admin") {
      const updateData: Partial<typeof users.$inferInsert> = {
        updatedAt: new Date(),
      };
      if (updates.name !== undefined) updateData.name = updates.name;
      if (updates.role !== undefined) updateData.role = updates.role as UserRole;
      if (updates.status !== undefined) updateData.status = updates.status as UserStatus;
      if (updates.siteId !== undefined) updateData.siteId = updates.siteId || null;
      if (updates.professorId !== undefined) updateData.professorId = updates.professorId || null;
      if (updates.canInviteStudents !== undefined) updateData.canInviteStudents = updates.canInviteStudents;

      const [updatedUser] = await db
        .update(users)
        .set(updateData)
        .where(eq(users.id, userId))
        .returning();

      res.json({ user: formatDoc(updatedUser) });
      return;
    }

    res.status(403).json({ error: "Forbidden." });
  } catch (err) {
    next(err);
  }
});

export default router;