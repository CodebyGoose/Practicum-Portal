import { put } from "@vercel/blob";

export interface StoredFile {
  url: string;
  fileName: string;
}

/**
 * Uploads a report file to Vercel Blob. Requires BLOB_READ_WRITE_TOKEN in
 * the environment; throws a clear error when storage isn't configured so
 * the upload route can surface it to the student.
 */
export async function uploadFile(file: { name: string }, buffer: Buffer): Promise<StoredFile> {
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) throw new Error("File storage is not configured (BLOB_READ_WRITE_TOKEN missing).");

  const safeName = file.name.replace(/[^\w.\-]+/g, "_");
  const { url } = await put(`reports/${Date.now()}-${safeName}`, buffer, {
    access: "public",
    token,
  });
  return { url, fileName: file.name };
}