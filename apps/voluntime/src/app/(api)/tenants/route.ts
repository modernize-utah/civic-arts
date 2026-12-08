import { authenticate } from "@/lib/api/access";
import { forbidden } from "@/lib/api/errors";
import { listTenants } from "@/lib/api/features/tenants";
import { query } from "@/lib/api/json";
import { respond } from "@/lib/api/respond";

export function GET(request: Request) {
  return respond(async () => listTenants(await authenticate(request), query(request)));
}

export function POST() {
  return respond(async () => {
    forbidden();
  });
}

