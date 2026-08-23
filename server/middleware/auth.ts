import { getAuth } from "@clerk/express";
import type { RequestHandler } from "express";
import { db, users, formatDoc, type UserRole } from "../db";
import { eq } from "drizzle-orm";

/**
 * Authenticates the request against Clerk and attaches the linked PostgreSQL
 * user record to req.appUser. Responds 401 when there's no session and 403
 * when the account isn't linked yet or has been suspended.
 */
export const requireAuth: RequestHandler = async (req, res, next) => {
  try {
    const { userId } = getAuth(req);
    if (!userId) {
      res.status(401).json({ error: "You must be signed in." });
      return;
    }
    const [user] = await db.select().from(users).where(eq(users.clerkId, userId)).limit(1);
    if (!user) {
      res.status(403).json({ error: "Your account isn't linked yet. Please try again in a moment." });
      return;
    }
    if (user.status !== "active") {
      res.status(403).json({ error: "Your account has been suspended." });
      return;
    }
    req.appUser = formatDoc(user);
    next();
  } catch (err) {
    next(err);
  }
};

/** requireAuth plus a role check against the linked user record. */
export function requireRole(...roles: UserRole[]): RequestHandler {
  return async (req, res, next) => {
    try {
      const { userId } = getAuth(req);
      if (!userId) {
        res.status(401).json({ error: "You must be signed in." });
        return;
      }
      const [user] = await db.select().from(users).where(eq(users.clerkId, userId)).limit(1);
      if (!user) {
        res.status(403).json({ error: "Your account isn't linked yet. Please try again in a moment." });
        return;
      }
      if (user.status !== "active") {
        res.status(403).json({ error: "Your account has been suspended." });
        return;
      }
      if (!roles.includes(user.role)) {
        res.status(403).json({ error: "Forbidden." });
        return;
      }
      req.appUser = formatDoc(user);
      next();
    } catch (err) {
      next(err);
    }
  };
}