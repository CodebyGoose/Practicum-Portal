import { Router } from "express";
import { clerkClient } from "@clerk/express";
import { requireAuth } from "../middleware/auth";
import { db, invitations, formatDoc, formatDocs } from "../db";
import { invitationCreateSchema, firstZodMessage } from "../lib/validations";
import { desc, eq } from "drizzle-orm";

const router = Router();

/**
 * POST /api/invitations
 *   - admin: may invite professors, supervisors (and students)
 *   - professor: may invite students only, and only if granted invite rights
 *
 * Creates a Clerk invitation carrying the intended role/links in public
 * metadata, plus a matching database record so the webhook can mark it
 * accepted once the person signs up.
 */
router.post("/", requireAuth, async (req, res, next) => {
  try {
    const me = req.appUser!;
    const parsed = invitationCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: firstZodMessage(parsed.error) });
      return;
    }
    const { role, name, email, siteId } = parsed.data;

    if (me.role === "professor" && (role !== "student" || !me.canInviteStudents)) {
      res.status(403).json({ error: "Professors can only invite students, and only when granted invite rights." });
      return;
    }
    if (me.role !== "admin" && me.role !== "professor") {
      res.status(403).json({ error: "Forbidden." });
      return;
    }

    const publicMetadata = {
      practicumPortal: {
        role,
        name,
        professorId: role === "student" ? me.id : undefined,
        siteId: role === "student" && siteId ? siteId : undefined,
        supervisedSiteIds: role === "supervisor" && siteId ? [siteId] : undefined,
        canInviteStudents: role === "professor" ? false : undefined,
      },
    };

    let clerkInvitationId: string | null = null;
    let invitationUrl: string | null = null;
    try {
      const clerkInvitation = await clerkClient.invitations.createInvitation({
        emailAddress: email,
        publicMetadata,
        notify: true,
        redirectUrl: process.env.VITE_APP_URL ? `${process.env.VITE_APP_URL}/sign-up` : undefined,
      });
      clerkInvitationId = clerkInvitation.id;
      invitationUrl = (clerkInvitation as any).url || null;
    } catch (clerkErr: any) {
      const msg =
        clerkErr?.errors?.[0]?.longMessage ||
        clerkErr?.errors?.[0]?.message ||
        clerkErr?.message ||
        "Failed to send Clerk invitation.";
      res.status(400).json({ error: msg });
      return;
    }

    const [invitation] = await db
      .insert(invitations)
      .values({
        email,
        role,
        professorId: role === "student" ? me.id : null,
        siteId: role === "student" && siteId ? siteId : role === "supervisor" && siteId ? siteId : null,
        status: "pending",
        clerkInvitationId,
      })
      .returning();

    res.status(201).json({
      ok: true,
      invitationId: clerkInvitationId,
      invitationUrl,
      invitation: formatDoc(invitation),
    });
  } catch (err) {
    next(err);
  }
});

/** GET /api/invitations — admin sees all, professors see their student invites. */
router.get("/", requireAuth, async (req, res, next) => {
  try {
    const me = req.appUser!;
    const results =
      me.role === "admin"
        ? await db.select().from(invitations).orderBy(desc(invitations.createdAt))
        : await db.select().from(invitations).where(eq(invitations.professorId, me.id)).orderBy(desc(invitations.createdAt));

    res.json({ invitations: formatDocs(results) });
  } catch (err) {
    next(err);
  }
});

export default router;