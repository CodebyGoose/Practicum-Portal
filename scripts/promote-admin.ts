import "dotenv/config";
import { db, users } from "../server/db";
import { eq } from "drizzle-orm";

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email) {
    console.error("Usage: npm run make-admin <email>");
    process.exit(1);
  }

  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (!user) {
    console.error(`User with email "${email}" not found in database. Sign up first on http://localhost:5173/sign-up`);
    process.exit(1);
  }

  await db
    .update(users)
    .set({ role: "admin", status: "active", canInviteStudents: true, updatedAt: new Date() })
    .where(eq(users.id, user.id));

  console.log(`✅ Successfully promoted "${user.name}" (${user.email}) to Admin!`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
