import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { db, reports, users, formatDoc, formatDocs, type ReportStatus } from "../db";
import { reportCreateSchema, reportReviewSchema, firstZodMessage } from "../lib/validations";
import { desc, eq, inArray, and } from "drizzle-orm";

const router = Router();

/**
 * GET /api/reports
 *   - student: own reports
 *   - professor: reports from their students
 *   - supervisor: reports from students at their supervised sites
 *   - admin: everything
 */
router.get("/", requireAuth, async (req, res, next) => {
  try {
    const me = req.appUser!;

    if (me.role === "student") {
      const studentReports = await db
        .select()
        .from(reports)
        .where(eq(reports.studentId, me.id))
        .orderBy(desc(reports.submittedAt));
      res.json({ reports: formatDocs(studentReports) });
      return;
    }

    let targetStudentIds: string[] | null = null;

    if (me.role === "professor") {
      const students = await db
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.role, "student"), eq(users.professorId, me.id)));
      targetStudentIds = students.map((s) => s.id);
      if (targetStudentIds.length === 0) {
        res.json({ reports: [] });
        return;
      }
    } else if (me.role === "supervisor") {
      const siteIds = me.supervisedSiteIds ?? [];
      if (siteIds.length === 0) {
        res.json({ reports: [] });
        return;
      }
      const students = await db
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.role, "student"), inArray(users.siteId, siteIds)));
      targetStudentIds = students.map((s) => s.id);
      if (targetStudentIds.length === 0) {
        res.json({ reports: [] });
        return;
      }
    }

    const baseQuery = db
      .select({
        report: reports,
        studentName: users.name,
        studentEmail: users.email,
        studentId: users.id,
      })
      .from(reports)
      .leftJoin(users, eq(reports.studentId, users.id));

    const rows = targetStudentIds
      ? await baseQuery.where(inArray(reports.studentId, targetStudentIds)).orderBy(desc(reports.submittedAt))
      : await baseQuery.orderBy(desc(reports.submittedAt));

    const formattedReports = rows.map((row) => ({
      ...formatDoc(row.report),
      studentId: {
        _id: row.studentId,
        id: row.studentId,
        name: row.studentName,
        email: row.studentEmail,
      },
    }));

    res.json({ reports: formattedReports });
  } catch (err) {
    next(err);
  }
});

/** POST /api/reports — students submit their own report. */
router.post("/", requireAuth, async (req, res, next) => {
  try {
    const me = req.appUser!;
    if (me.role !== "student") {
      res.status(403).json({ error: "Only students submit reports." });
      return;
    }
    const parsed = reportCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: firstZodMessage(parsed.error) });
      return;
    }
    const [report] = await db
      .insert(reports)
      .values({
        ...parsed.data,
        studentId: me.id,
        status: "pending",
      })
      .returning();

    res.status(201).json({ report: formatDoc(report) });
  } catch (err) {
    next(err);
  }
});

/** PATCH /api/reports — professor (or admin) reviews a student's report. */
router.patch("/", requireAuth, async (req, res, next) => {
  try {
    const me = req.appUser!;
    if (me.role !== "professor" && me.role !== "admin") {
      res.status(403).json({ error: "Forbidden." });
      return;
    }
    const parsed = reportReviewSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: firstZodMessage(parsed.error) });
      return;
    }
    const { reportId, status, feedback } = parsed.data;

    const [report] = await db.select().from(reports).where(eq(reports.id, reportId)).limit(1);
    if (!report) {
      res.status(404).json({ error: "Report not found." });
      return;
    }

    if (me.role === "professor") {
      const [student] = await db.select().from(users).where(eq(users.id, report.studentId)).limit(1);
      if (!student || student.professorId !== me.id) {
        res.status(403).json({ error: "That report isn't from one of your students." });
        return;
      }
    }

    const [updatedReport] = await db
      .update(reports)
      .set({
        status: status as ReportStatus,
        feedback: feedback ?? null,
        updatedAt: new Date(),
      })
      .where(eq(reports.id, reportId))
      .returning();

    res.json({ report: formatDoc(updatedReport) });
  } catch (err) {
    next(err);
  }
});

export default router;