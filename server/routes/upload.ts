import { Router } from "express";
import multer from "multer";
import { requireAuth } from "../middleware/auth";
import { uploadFile } from "../lib/storage";

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024 },
});

/**
 * POST /api/reports/upload
 * Accepts a multipart "file" field, stores it in Vercel Blob, and returns
 * the public URL plus the original name for the report record. The 4MB cap
 * keeps requests under Vercel's serverless body limit.
 */
router.post("/", requireAuth, upload.single("file"), async (req, res, next) => {
  try {
    const me = req.appUser!;
    if (me.role !== "student") {
      res.status(403).json({ error: "Only students upload reports." });
      return;
    }
    if (!req.file) {
      res.status(400).json({ error: "Attach a file to upload." });
      return;
    }
    const stored = await uploadFile({ name: req.file.originalname }, req.file.buffer);
    res.status(201).json(stored);
  } catch (err) {
    next(err);
  }
});

export default router;