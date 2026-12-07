export function portalOrigin() {
  return process.env.NEXT_PUBLIC_PORTAL_ORIGIN ?? "http://localhost:3000";
}

export function adminOrigin() {
  return process.env.NEXT_PUBLIC_ADMIN_ORIGIN ?? "http://localhost:3005";
}

export function portalPath(path: string) {
  return `${portalOrigin()}${path.startsWith("/") ? path : `/${path}`}`;
}
