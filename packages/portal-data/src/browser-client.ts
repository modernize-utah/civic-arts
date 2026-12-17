// Browser uploads only. Reads and writes go through server actions.

const UPLOAD_ROUTE = "/api/storage/upload";

export type UploadResult =
  | { ok: true; pathname: string }
  | { ok: false; error: string };

/** Upload a file with a one-time signed path/token from a start*Upload server action. */
export async function uploadToSignedUrl(input: {
  bucket: string;
  path: string;
  token: string;
  file: Blob;
  contentType?: string;
}): Promise<UploadResult> {
  const form = new FormData();
  form.set("bucket", input.bucket);
  form.set("path", input.path);
  form.set("token", input.token);
  if (input.contentType) form.set("contentType", input.contentType);
  form.set("file", input.file);
  try {
    const response = await fetch(UPLOAD_ROUTE, { method: "POST", body: form, credentials: "same-origin" });
    const body = (await response.json().catch(() => ({}))) as { pathname?: string; error?: string };
    if (!response.ok || !body.pathname) {
      return { ok: false, error: body.error ?? `upload_failed_${response.status}` };
    }
    return { ok: true, pathname: body.pathname };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "upload_failed" };
  }
}
