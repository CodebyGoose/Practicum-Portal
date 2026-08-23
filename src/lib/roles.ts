export const ROLES = {
  ADMIN: "admin",
  PROFESSOR: "professor",
  STUDENT: "student",
  SUPERVISOR: "supervisor",
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Admin",
  professor: "Professor",
  student: "Student",
  supervisor: "Supervisor",
};

export function homePathForRole(role: Role): string {
  switch (role) {
    case "admin":
      return "/admin";
    case "professor":
      return "/professor";
    case "student":
      return "/student";
    case "supervisor":
      return "/supervisor";
  }
}

/**
 * Shape of the authenticated user's application record returned by
 * GET /api/me. ObjectIds are serialized to strings by JSON.
 */
export type AppUser = {
  _id: string;
  clerkId: string;
  email: string;
  name: string;
  role: Role;
  status: "active" | "suspended";
  professorId?: string | null;
  siteId?: string | null;
  supervisedSiteIds?: string[];
  canInviteStudents?: boolean;
  createdAt?: string;
  updatedAt?: string;
};
