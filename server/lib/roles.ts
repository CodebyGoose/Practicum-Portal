import type { UserRole } from "../db";

export const ROLES: readonly UserRole[] = ["admin", "professor", "student", "supervisor"] as const;