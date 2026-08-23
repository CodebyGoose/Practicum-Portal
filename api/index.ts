import { createApp } from "../server/app";

// Vercel serverless entrypoint. vercel.json rewrites /api/(.*) to this
// function; the Express routes already carry the /api prefix to match.
const app = createApp({ ensureDb: true });

export default app;