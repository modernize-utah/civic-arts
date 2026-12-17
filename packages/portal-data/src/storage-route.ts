import { readSession } from "@mc/auth";
import { NextResponse } from "next/server";
import { localBlobRead } from "./local-blob";
import { isSafeStoragePath, serverStorage, verifyUploadToken } from "./storage";

const buckets = new Set(["profile-photos", "org-documents", "report-photos", "final-reports", "brand"]);
const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

// POST /api/storage/upload with form fields bucket, path, token, and file. The token comes from a server action
// that already checked the person may add this file; this route only checks the token and the session.
export async function handleStorageUpload(request: Request) {
  const session = await readSession({
    issuer: process.env.AUTH_ISSUER ?? "http://localhost:3002",
    clientId: process.env.AUTH_CLIENT_ID ?? "portal",
    cookieHeader: request.headers.get("cookie"),
  });
  if (!session) return NextResponse.json({ error: "not_signed_in" }, { status: 401 });

  const form = await request.formData().catch(() => null);
  const bucket = String(form?.get("bucket") ?? "");
  const path = String(form?.get("path") ?? "");
  const token = String(form?.get("token") ?? "");
  const file = form?.get("file");
  if (!buckets.has(bucket) || !isSafeStoragePath(path) || !(file instanceof Blob)) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  if (!verifyUploadToken(bucket, path, token)) return NextResponse.json({ error: "bad_token" }, { status: 403 });
  if (file.size > MAX_UPLOAD_BYTES) return NextResponse.json({ error: "too_large" }, { status: 413 });

  const contentType = String(form?.get("contentType") ?? "") || file.type || undefined;
  const result = await serverStorage(bucket).upload(path, file, { contentType });
  if (result.error) return NextResponse.json({ error: result.error.message }, { status: 503 });
  return NextResponse.json({ pathname: result.data.pathname });
}

/** Serves a file from the local .data/blob store (used when Vercel Blob is not configured). */
export async function handleStorageFile(pathnameParts: string[]) {
  const pathname = pathnameParts.map(decodeURIComponent).join("/");
  const [bucket, ...rest] = pathname.split("/");
  const path = rest.join("/");
  if (!buckets.has(bucket) || !isSafeStoragePath(path)) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  try {
    const bytes = await localBlobRead(pathname);
    return new NextResponse(bytes, {
      headers: {
        "content-type": "application/octet-stream",
        "cache-control": "private, max-age=60",
      },
    });
  } catch {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
}
