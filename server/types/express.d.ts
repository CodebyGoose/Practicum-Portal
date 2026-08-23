import type { DbUser } from "../db/schema";

export type AppUser = DbUser & { _id: string };

declare global {
  namespace Express {
    interface Request {
      appUser?: AppUser;
    }
  }
}

export {};