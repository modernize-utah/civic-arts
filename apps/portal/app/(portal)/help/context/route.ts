import { contextualHelpFor } from "@/lib/help-for";

// Contextual help for the selected page. The modal stays on the current route and loads this.
export async function GET(request: Request) {
  const page = new URL(request.url).searchParams.get("page") ?? "/";
  const help = await contextualHelpFor(page);
  return Response.json(help);
}
