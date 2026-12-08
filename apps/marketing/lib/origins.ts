export function adminOrigin() {
  return process.env.NEXT_PUBLIC_ADMIN_ORIGIN ?? "http://localhost:3005";
}
