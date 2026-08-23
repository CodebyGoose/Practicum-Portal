import {
  pgTable,
  uuid,
  varchar,
  text,
  doublePrecision,
  boolean,
  timestamp,
  jsonb,
} from "drizzle-orm/pg-core";
import { sql, relations } from "drizzle-orm";

export type UserRole = "admin" | "professor" | "student" | "supervisor";
export type UserStatus = "active" | "suspended";
export type InvitationStatus = "pending" | "accepted" | "revoked";
export type ReportStatus = "pending" | "approved" | "rejected" | "revision_requested";
export type AnnouncementAudience = "admin" | "professor" | "student" | "supervisor" | "all";

export interface LocationSnapshot {
  at: string | Date;
  lat: number;
  lng: number;
  accuracyMeters: number;
  withinFence: boolean;
  distanceFromSiteMeters: number;
}

// 1. Users Table
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  clerkId: varchar("clerk_id", { length: 255 }).notNull().unique(),
  email: varchar("email", { length: 255 }).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  role: varchar("role", { length: 32 }).$type<UserRole>().notNull(),
  status: varchar("status", { length: 32 }).$type<UserStatus>().default("active").notNull(),
  professorId: uuid("professor_id"),
  siteId: uuid("site_id"),
  supervisedSiteIds: jsonb("supervised_site_ids").$type<string[]>().default(sql`'[]'::jsonb`),
  canInviteStudents: boolean("can_invite_students").default(false).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// 2. Sites Table
export const sites = pgTable("sites", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 255 }).notNull(),
  address: text("address").notNull(),
  lat: doublePrecision("lat").notNull(),
  lng: doublePrecision("lng").notNull(),
  radiusMeters: doublePrecision("radius_meters").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// 3. Invitations Table
export const invitations = pgTable("invitations", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: varchar("email", { length: 255 }).notNull(),
  role: varchar("role", { length: 32 }).$type<UserRole>().notNull(),
  professorId: uuid("professor_id"),
  siteId: uuid("site_id"),
  status: varchar("status", { length: 32 }).$type<InvitationStatus>().default("pending").notNull(),
  clerkInvitationId: varchar("clerk_invitation_id", { length: 255 }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// 4. Attendance Table
export const attendance = pgTable("attendance", {
  id: uuid("id").primaryKey().defaultRandom(),
  studentId: uuid("student_id").notNull(),
  siteId: uuid("site_id").notNull(),
  checkIn: jsonb("check_in").$type<LocationSnapshot>().notNull(),
  checkOut: jsonb("check_out").$type<LocationSnapshot | null>(),
  hoursLogged: doublePrecision("hours_logged").default(0).notNull(),
  flagged: boolean("flagged").default(false).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// 5. Reports Table
export const reports = pgTable("reports", {
  id: uuid("id").primaryKey().defaultRandom(),
  studentId: uuid("student_id").notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  fileName: varchar("file_name", { length: 255 }).notNull(),
  fileUrl: text("file_url").notNull(),
  status: varchar("status", { length: 32 }).$type<ReportStatus>().default("pending").notNull(),
  feedback: text("feedback"),
  submittedAt: timestamp("submitted_at", { withTimezone: true }).defaultNow().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// 6. Announcements Table
export const announcements = pgTable("announcements", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: varchar("title", { length: 160 }).notNull(),
  body: text("body").notNull(),
  authorId: uuid("author_id").notNull(),
  audience: varchar("audience", { length: 32 }).$type<AnnouncementAudience>().default("all").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// Relations
export const usersRelations = relations(users, ({ one, many }) => ({
  professor: one(users, {
    fields: [users.professorId],
    references: [users.id],
    relationName: "professorStudents",
  }),
  students: many(users, {
    relationName: "professorStudents",
  }),
  site: one(sites, {
    fields: [users.siteId],
    references: [sites.id],
  }),
  attendanceRecords: many(attendance),
  reports: many(reports),
  announcements: many(announcements),
}));

export const sitesRelations = relations(sites, ({ many }) => ({
  users: many(users),
  attendanceRecords: many(attendance),
}));

export const attendanceRelations = relations(attendance, ({ one }) => ({
  student: one(users, {
    fields: [attendance.studentId],
    references: [users.id],
  }),
  site: one(sites, {
    fields: [attendance.siteId],
    references: [sites.id],
  }),
}));

export const reportsRelations = relations(reports, ({ one }) => ({
  student: one(users, {
    fields: [reports.studentId],
    references: [users.id],
  }),
}));

export const announcementsRelations = relations(announcements, ({ one }) => ({
  author: one(users, {
    fields: [announcements.authorId],
    references: [users.id],
  }),
}));

// Helper types for App
export type DbUser = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type DbSite = typeof sites.$inferSelect;
export type InsertSite = typeof sites.$inferInsert;
export type DbInvitation = typeof invitations.$inferSelect;
export type InsertInvitation = typeof invitations.$inferInsert;
export type DbAttendance = typeof attendance.$inferSelect;
export type InsertAttendance = typeof attendance.$inferInsert;
export type DbReport = typeof reports.$inferSelect;
export type InsertReport = typeof reports.$inferInsert;
export type DbAnnouncement = typeof announcements.$inferSelect;
export type InsertAnnouncement = typeof announcements.$inferInsert;

/**
 * Normalizes any database entity to have `_id: id` so frontend contracts remain 100% compatible.
 */
export function formatDoc<T extends { id: string }>(item: T): T & { _id: string } {
  return {
    ...item,
    _id: item.id,
  };
}

export function formatDocs<T extends { id: string }>(items: T[]): (T & { _id: string })[] {
  return items.map(formatDoc);
}
