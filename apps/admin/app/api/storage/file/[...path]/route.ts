import { handleStorageFile } from "@mc/portal-data/storage-route";

export async function GET(_request: Request, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  return handleStorageFile(path);
}
