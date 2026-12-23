export function portalOrigin() {
  return process.env.NEXT_PUBLIC_PORTAL_ORIGIN ?? "http://localhost:3000";
}

export function adminOrigin() {
  return process.env.NEXT_PUBLIC_ADMIN_ORIGIN ?? "http://localhost:3005";
}

export function portalPath(path: string) {
  return `${portalOrigin()}${path.startsWith("/") ? path : `/${path}`}`;
}

export function timetrackOrigin() {
  return process.env.NEXT_PUBLIC_TIMETRACK_ORIGIN ?? "http://localhost:3025";
}

export function timetrackPath(path: string) {
  return `${timetrackOrigin()}${path.startsWith("/") ? path : `/${path}`}`;
}
