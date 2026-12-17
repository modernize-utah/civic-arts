import { sessionProxy } from "@mc/auth/next";
import { isPublicPath } from "@mc/portal-core/auth/session";

export const proxy = sessionProxy({ clientId: "portal", isPublicPath });

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
