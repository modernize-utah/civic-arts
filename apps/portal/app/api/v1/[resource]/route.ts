import { callProcedure, ProcedureError } from "@/lib/data/client";
import { isResource } from "@mc/portal-core/services/scopes";

export const dynamic = "force-dynamic";

function fail(error: string, status: number) {
  return Response.json({ error }, { status, headers: { "cache-control": "no-store" } });
}

export async function GET(request: Request, context: { params: Promise<{ resource: string }> }) {
  const { resource } = await context.params;
  if (!isResource(resource)) return fail("not_found", 404);
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return fail("invalid_token", 401);

  const url = new URL(request.url);
  const since = url.searchParams.get("updated_since");
  const cursor = url.searchParams.get("cursor");
  const limit = Number(url.searchParams.get("limit") ?? "100");
  const snapshot = url.searchParams.get("snapshot") === "1";
  if (since && Number.isNaN(Date.parse(since))) return fail("invalid_request", 400);
  if (!Number.isInteger(limit) || limit < 1) return fail("invalid_request", 400);

  try {
    const data = await callProcedure(null, "integration_list", {
      p_token: token,
      p_resource: resource,
      p_updated_since: since,
      p_cursor: cursor,
      p_limit: limit,
      p_snapshot: snapshot,
    });
    return Response.json(data, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    const message = error instanceof ProcedureError ? error.message : error instanceof Error ? error.message : "";
    if (/insufficient_scope/.test(message)) return fail("insufficient_scope", 403);
    if (/not_found/.test(message)) return fail("not_found", 404);
    if (/invalid_cursor|invalid_request|invalid/.test(message) && !/invalid_token/.test(message)) return fail("invalid_request", 400);
    return fail("invalid_token", 401);
  }
}
