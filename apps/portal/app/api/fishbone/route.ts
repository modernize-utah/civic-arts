import {
  ensureFishboneMainBoard,
  fishboneNewBoardPublic,
  isFishboneTable,
  runFishboneOperation,
  ProcedureError,
  type DirectoryRequest,
} from "@mc/portal-data/fishbone";

export const dynamic = "force-dynamic";

type QueryBody = {
  kind?: "query";
  table: string;
  action: DirectoryRequest["action"];
  filters?: DirectoryRequest["filters"];
  ordering?: DirectoryRequest["ordering"];
  take?: number;
  skip?: number;
  one?: boolean;
  payload?: DirectoryRequest["payload"];
};

type RpcBody = {
  kind: "rpc";
  name: string;
  args?: Record<string, unknown>;
};

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "cache-control": "no-store" } });
}

export async function POST(request: Request) {
  let body: QueryBody | RpcBody;
  try {
    body = (await request.json()) as QueryBody | RpcBody;
  } catch {
    return json({ data: null, error: { message: "invalid_json" } }, 400);
  }

  if (body && "kind" in body && body.kind === "rpc") {
    if (body.name !== "fishbone_new_board") {
      return json({ data: null, error: { message: "unknown_procedure", code: "P0001" } });
    }
    try {
      await ensureFishboneMainBoard();
      const slug = await fishboneNewBoardPublic();
      return json({ data: slug, error: null });
    } catch (error) {
      const message = error instanceof Error ? error.message : "rpc_failed";
      const code = error instanceof ProcedureError ? error.code : undefined;
      return json({ data: null, error: { message, code } });
    }
  }

  const query = body as QueryBody;
  if (!query?.table || !isFishboneTable(query.table)) {
    return json({ data: null, error: { message: "not_allowed", code: "42501" } }, 403);
  }

  if (query.table === "fishbone_boards" && query.action === "select") {
    await ensureFishboneMainBoard();
  }

  const result = await runFishboneOperation({
    table: query.table,
    action: query.action ?? "select",
    filters: query.filters ?? [],
    ordering: query.ordering ?? [],
    take: query.take,
    skip: query.skip,
    one: Boolean(query.one),
    payload: query.payload ?? null,
  });
  return json(result);
}
