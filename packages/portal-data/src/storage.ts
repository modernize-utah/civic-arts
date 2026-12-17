import { createHmac, timingSafeEqual } from "node:crypto";
import { storageEnv } from "@mc/config/env";
import { del, head, put } from "@vercel/blob";
import { localBlobDel, localBlobHead, localBlobPut, localBlobRead } from "./local-blob";

// Files live in one Blob store under "<bucket>/<path>". A server action decides who may upload and hands the
// browser a short-lived token for exactly one bucket and path; the upload route checks it before writing.
// When BLOB_READ_WRITE_TOKEN is unset, files go under .data/blob/ and are served from /api/storage/file/.

const UPLOAD_TTL_SECONDS = 10 * 60;
export const STORAGE_UPLOAD_ROUTE = "/api/storage/upload";
export const STORAGE_FILE_ROUTE = "/api/storage/file";

type Result<T> = { data: T; error: null } | { data: null; error: { message: string } };

function blobConfigured() {
  return Boolean(storageEnv().BLOB_READ_WRITE_TOKEN);
}

function signingKey() {
  const env = storageEnv();
  return env.BLOB_READ_WRITE_TOKEN ?? env.AUTH_CLIENT_SECRET ?? "local-storage-without-blob";
}

function signature(bucket: string, path: string, expires: number) {
  return createHmac("sha256", signingKey()).update(`${bucket}\n${path}\n${expires}`).digest("base64url");
}

export function signUploadToken(bucket: string, path: string, now = Date.now()) {
  const expires = Math.floor(now / 1000) + UPLOAD_TTL_SECONDS;
  return `${expires}.${signature(bucket, path, expires)}`;
}

export function verifyUploadToken(bucket: string, path: string, token: string, now = Date.now()) {
  const [rawExpires, given] = token.split(".");
  const expires = Number(rawExpires);
  if (!Number.isInteger(expires) || !given || expires < Math.floor(now / 1000)) return false;
  const expected = Buffer.from(signature(bucket, path, expires));
  const actual = Buffer.from(given);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export function isSafeStoragePath(path: string) {
  return /^[A-Za-z0-9][A-Za-z0-9._/-]{0,300}$/.test(path) && !path.includes("..") && !path.includes("//");
}

function pathname(bucket: string, path: string) {
  return `${bucket}/${path}`;
}

async function urlFor(bucket: string, path: string) {
  if (!blobConfigured()) {
    const local = await localBlobHead(pathname(bucket, path));
    return local?.url ?? null;
  }
  try {
    return (await head(pathname(bucket, path))).url;
  } catch {
    return null;
  }
}

export function serverStorage(bucket: string) {
  return {
    async createSignedUrl(path: string, _seconds?: number, _options?: { download?: string }): Promise<Result<{ signedUrl: string }>> {
      const url = await urlFor(bucket, path);
      return url ? { data: { signedUrl: url }, error: null } : { data: null, error: { message: "not_found" } };
    },
    async createSignedUrls(paths: string[], _seconds?: number) {
      const urls = await Promise.all(paths.map((path) => urlFor(bucket, path)));
      return {
        data: paths.map((path, index) => ({ path, signedUrl: urls[index] ?? "", error: urls[index] ? null : "not_found" })),
        error: null,
      };
    },
    async createSignedUploadUrl(path: string): Promise<Result<{ path: string; token: string; signedUrl: string }>> {
      if (!isSafeStoragePath(path)) return { data: null, error: { message: "bad_path" } };
      return { data: { path, token: signUploadToken(bucket, path), signedUrl: STORAGE_UPLOAD_ROUTE }, error: null };
    },
    async upload(
      path: string,
      body: Blob | Buffer,
      options?: { contentType?: string; upsert?: boolean },
    ): Promise<Result<{ pathname: string }>> {
      if (!isSafeStoragePath(path)) return { data: null, error: { message: "bad_path" } };
      if (!blobConfigured()) {
        const local = await localBlobPut(pathname(bucket, path), body);
        return { data: { pathname: local.pathname }, error: null };
      }
      const blob = await put(pathname(bucket, path), body, {
        access: "public",
        contentType: options?.contentType,
        allowOverwrite: options?.upsert ?? false,
      });
      return { data: { pathname: blob.pathname }, error: null };
    },
    async remove(paths: string[]): Promise<Result<string[]>> {
      const safe = paths.filter(isSafeStoragePath);
      if (!safe.length) return { data: [], error: null };
      if (!blobConfigured()) {
        await localBlobDel(safe.map((path) => pathname(bucket, path)));
        return { data: safe, error: null };
      }
      await del(safe.map((path) => pathname(bucket, path)));
      return { data: safe, error: null };
    },
    async download(path: string): Promise<Result<Blob>> {
      if (!blobConfigured()) {
        try {
          const bytes = await localBlobRead(pathname(bucket, path));
          return { data: new Blob([bytes]), error: null };
        } catch {
          return { data: null, error: { message: "not_found" } };
        }
      }
      const url = await urlFor(bucket, path);
      if (!url) return { data: null, error: { message: "not_found" } };
      const response = await fetch(url);
      if (!response.ok) return { data: null, error: { message: `download_failed_${response.status}` } };
      return { data: await response.blob(), error: null };
    },
  };
}
