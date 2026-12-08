import { authenticate } from "@/lib/api/access";
import { forbidden } from "@/lib/api/errors";
import { getTenant, parseUpdateTenant, updateTenant } from "@/lib/api/features/tenants";
import { withGuids } from "@/lib/api/guid";
import { readBody } from "@/lib/api/json";
import { respond } from "@/lib/api/respond";

export const GET = withGuids<{ id: string }>(async (request, { id }) => getTenant(await authenticate(request), id));

export const PATCH = withGuids<{ id: string }>(async (request, { id }) => {
  const access = await authenticate(request);
  return updateTenant(access, id, parseUpdateTenant(await readBody(request)));
});

export function DELETE() {
  return respond(async () => {
    forbidden();
  });
}
