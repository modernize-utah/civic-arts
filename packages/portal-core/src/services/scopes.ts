// Published grants. Sign-in scopes go on the ID token. Read scopes allow the API and,
// for the matching events, webhook delivery. Portal permission keys are not included.

export const SIGN_IN_SCOPES = ["openid", "profile", "email", "memberships"] as const;

export const READ_SCOPES = [
  "people.read",
  "organizations.read",
  "roles.read",
  "memberships.read",
  "positions.read",
] as const;

export const RESOURCES = ["people", "organizations", "roles", "memberships", "positions", "directory"] as const;

export type Resource = (typeof RESOURCES)[number];

export const EVENT_TYPES = [
  "person.created",
  "person.updated",
  "person.deactivated",
  "organization.created",
  "organization.updated",
  "role.created",
  "role.updated",
  "membership.started",
  "membership.updated",
  "membership.suspended",
  "membership.ended",
  "position.started",
  "position.updated",
  "position.ended",
] as const;

export const SCOPE_FOR_EVENT: Record<(typeof EVENT_TYPES)[number], string> = {
  "person.created": "people.read",
  "person.updated": "people.read",
  "person.deactivated": "people.read",
  "organization.created": "organizations.read",
  "organization.updated": "organizations.read",
  "role.created": "roles.read",
  "role.updated": "roles.read",
  "membership.started": "memberships.read",
  "membership.updated": "memberships.read",
  "membership.suspended": "memberships.read",
  "membership.ended": "memberships.read",
  "position.started": "positions.read",
  "position.updated": "positions.read",
  "position.ended": "positions.read",
};

export const ACCESS_TOKEN_SECONDS = 15 * 60;
export const ID_TOKEN_SECONDS = 15 * 60;

export function isResource(value: string): value is Resource {
  return (RESOURCES as readonly string[]).includes(value);
}
