import { z } from "zod";

export const siteCreateSchema = z.object({
  name: z.string().min(2).max(120),
  address: z.string().min(3).max(300),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  radiusMeters: z.number().positive().max(5000),
});

export const invitationCreateSchema = z.object({
  role: z.enum(["professor", "supervisor", "student"]),
  name: z.string().min(2).max(120),
  email: z.email(),
  siteId: z.string().optional(),
});

export const announcementCreateSchema = z.object({
  title: z.string().min(1).max(160),
  body: z.string().min(1).max(5000),
});

export const reportCreateSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(5000).optional(),
  fileUrl: z.url(),
  fileName: z.string().min(1).max(200),
});

export const reportReviewSchema = z.object({
  reportId: z.string().min(1),
  status: z.enum(["approved", "rejected", "revision_requested"]),
  feedback: z.string().max(2000).optional(),
});

export const checkInOutSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  accuracyMeters: z.number().min(0).max(10000).default(0),
});

export const userPatchSchema = z.object({
  userId: z.string().min(1),
  role: z.enum(["admin", "professor", "student", "supervisor"]).optional(),
  status: z.enum(["active", "suspended"]).optional(),
  siteId: z.string().nullable().optional(),
  professorId: z.string().nullable().optional(),
  canInviteStudents: z.boolean().optional(),
  name: z.string().min(2).max(120).optional(),
});

export function firstZodMessage(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Invalid input.";
}