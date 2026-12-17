import { z } from "zod";

// One convention for server-action input and results. Actions validate with these helpers, then either
// redirect with a `?msg=` code (form posts) or return an ActionResult (client-called actions). The database
// checks every rule again; these checks only turn bad input away early with a clear problem code.

/** Matches any 8-4-4-4-12 hex id, including sample ids that are not RFC 4122 versioned. */
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isUuid = (value: unknown): value is string => typeof value === "string" && UUID.test(value);

export const uuid = z.string().regex(UUID, "invalid");

/** A trimmed text field from a form post; missing fields read as "". */
export const formText = (formData: FormData, key: string) => String(formData.get(key) ?? "").trim();

/** Validates a form post against a zod object schema. Repeated keys keep their last value. */
export function parseForm<S extends z.ZodType>(schema: S, formData: FormData) {
  return schema.safeParse(Object.fromEntries(formData));
}

/** What a client-called server action returns: success with optional fields, or a problem code for Notice. */
export type ActionResult<T extends object = object> = ({ ok: true } & T) | { ok: false; problem: string };
