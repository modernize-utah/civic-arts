// Filesystem stand-in for Vercel Blob when BLOB_READ_WRITE_TOKEN is unset (local/CI).
import { mkdir, readFile, rm, writeFile, access } from "node:fs/promises";
import { dirname, resolve, sep } from "node:path";

const root = () => resolve(process.cwd(), ".data", "blob");

function fullPath(pathname: string) {
  const target = resolve(root(), pathname);
  if (!target.startsWith(root() + sep) && target !== root()) {
    throw new Error("bad_path");
  }
  return target;
}

export async function localBlobPut(pathname: string, body: Blob | Buffer) {
  const file = fullPath(pathname);
  await mkdir(dirname(file), { recursive: true });
  const bytes = Buffer.isBuffer(body) ? body : Buffer.from(await body.arrayBuffer());
  await writeFile(file, bytes);
  return { pathname, url: `/api/storage/file/${pathname.split("/").map(encodeURIComponent).join("/")}` };
}

export async function localBlobHead(pathname: string) {
  try {
    await access(fullPath(pathname));
    return { url: `/api/storage/file/${pathname.split("/").map(encodeURIComponent).join("/")}` };
  } catch {
    return null;
  }
}

export async function localBlobDel(pathnames: string[]) {
  await Promise.all(
    pathnames.map(async (pathname) => {
      try {
        await rm(fullPath(pathname), { force: true });
      } catch {
        /* missing is fine */
      }
    }),
  );
}

export async function localBlobRead(pathname: string) {
  return readFile(fullPath(pathname));
}
