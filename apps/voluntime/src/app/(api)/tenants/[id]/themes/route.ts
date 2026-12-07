import { authenticate } from "@/lib/api/access";
import { listThemes } from "@/lib/api/features/themes";
import { withGuids } from "@/lib/api/guid";

export const GET = withGuids<{ id: string }>(async (request, { id }) =>
  listThemes(await authenticate(request), id),
);
