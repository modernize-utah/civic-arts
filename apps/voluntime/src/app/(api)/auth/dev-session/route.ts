import { createDevSession, parseDevSession } from "@/lib/api/features/auth";
import { readBody } from "@/lib/api/json";
import { respond } from "@/lib/api/respond";

export function POST(request: Request) {
  return respond(async () => createDevSession(parseDevSession(await readBody(request))));
}
