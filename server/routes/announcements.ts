import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { db, announcements, users, formatDoc, type AnnouncementAudience } from "../db";
import { announcementCreateSchema, firstZodMessage } from "../lib/validations";
import { desc, eq, or, inArray } from "drizzle-orm";

const router = Router();

const PROFESSOR_BROADCAST: AnnouncementAudience[] = ["professor", "all"];
const SUPERVISOR_BROADCAST: AnnouncementAudience[] = ["supervisor", "all"];

/**
 * GET /api/announcements — role-scoped:
 *   - admin: everything
 *   - professor: their own posts plus admin broadcasts
 *   - student: their professor's posts plus admin broadcasts
 *   - supervisor: admin broadcasts and supervisor-targeted posts
 */
router.get("/", requireAuth, async (req, res, next) => {
  try {
    const me = req.appUser!;

    const baseQuery = db
      .select({
        announcement: announcements,
        authorName: users.name,
        authorRole: users.role,
        authorId: users.id,
      })
      .from(announcements)
      .leftJoin(users, eq(announcements.authorId, users.id));

    let rows;

    switch (me.role) {
      case "admin":
        rows = await baseQuery.orderBy(desc(announcements.createdAt));
        break;
      case "professor":
        rows = await baseQuery
          .where(or(eq(announcements.authorId, me.id), inArray(announcements.audience, PROFESSOR_BROADCAST)))
          .orderBy(desc(announcements.createdAt));
        break;
      case "student":
        if (me.professorId) {
          rows = await baseQuery
            .where(or(eq(announcements.authorId, me.professorId), eq(announcements.audience, "all")))
            .orderBy(desc(announcements.createdAt));
        } else {
          rows = await baseQuery.where(eq(announcements.audience, "all")).orderBy(desc(announcements.createdAt));
        }
        break;
      case "supervisor":
        rows = await baseQuery
          .where(inArray(announcements.audience, SUPERVISOR_BROADCAST))
          .orderBy(desc(announcements.createdAt));
        break;
    }

    const formattedAnnouncements = rows.map((row) => ({
      ...formatDoc(row.announcement),
      authorId: {
        _id: row.authorId,
        id: row.authorId,
        name: row.authorName,
        role: row.authorRole,
      },
    }));

    res.json({ announcements: formattedAnnouncements });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/announcements — professors post to their students; admin posts
 * broadcast to everyone. Audience defaults server-side accordingly since the
 * client composer doesn't send one.
 */
router.post("/", requireAuth, async (req, res, next) => {
  try {
    const me = req.appUser!;
    if (me.role !== "professor" && me.role !== "admin") {
      res.status(403).json({ error: "Forbidden." });
      return;
    }
    const parsed = announcementCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: firstZodMessage(parsed.error) });
      return;
    }
    const [announcement] = await db
      .insert(announcements)
      .values({
        ...parsed.data,
        authorId: me.id,
        audience: me.role === "admin" ? "all" : "student",
      })
      .returning();

    res.status(201).json({ announcement: formatDoc(announcement) });
  } catch (err) {
    next(err);
  }
});

export default router;