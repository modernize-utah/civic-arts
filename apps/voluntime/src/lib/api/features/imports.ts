import { Prisma } from "@/generated/prisma/client";
import { Access } from "@/lib/api/access";
import { lockTenant, transaction } from "@/lib/api/db";
import { ApiError, validation } from "@/lib/api/errors";
import {
  type AccessType,
  type Body,
  dateOnly,
  description,
  has,
  normalizeAccessType,
  normalizeEmail,
  normalizeProjectType,
  personName,
  type ProjectType,
  requireName,
} from "@/lib/api/json";
import { maxImportRows } from "@/lib/import/parse-csv";
import { sendEmail } from "@/lib/api/mail";
import { appUrl } from "@/lib/api/security";
import { prisma } from "@/lib/prisma";

export type ImportError = { row: number; message: string };
export type ImportedPassword = { email: string; username: string; temporaryPassword: string };
export type ImportResult = {
  created: number;
  skipped: number;
  errors: ImportError[];
  passwords?: ImportedPassword[];
};

type RowResult =
  | { kind: "skip"; email?: string; username?: string; name?: string }
  | { kind: "created"; email?: string; username?: string; name?: string; password?: ImportedPassword };

export function parseImportRows(body: Body) {
  if (!has(body, "rows") || !Array.isArray(body.rows)) {
    validation("rows must be an array.");
  }

  if (body.rows.length > maxImportRows) {
    validation("A CSV import can include at most 1000 rows.");
  }

  return body.rows;
}

function isRecord(value: unknown): value is Body {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isBlank(row: Body) {
  return Object.values(row).every((value) => {
    if (value === null || value === undefined) {
      return true;
    }

    return typeof value === "string" && value.trim() === "";
  });
}

function text(row: Body, key: string) {
  if (!has(row, key) || row[key] === null || row[key] === undefined) {
    return null;
  }

  const value = row[key];
  if (typeof value !== "string" && typeof value !== "number" && typeof value !== "boolean") {
    validation(`${key} must be text.`);
  }

  const trimmed = String(value).trim();
  return trimmed.length === 0 ? null : trimmed;
}

function requiredText(row: Body, key: string) {
  return text(row, key) ?? validation(`${key} is required.`);
}

function enumWord(value: string) {
  const lower = value.trim().toLowerCase();
  return lower ? `${lower[0].toUpperCase()}${lower.slice(1)}` : lower;
}

function importBool(value: string, key: string) {
  const textValue = value.trim().toLowerCase();
  if (textValue === "true" || textValue === "yes" || textValue === "y" || textValue === "1") {
    return true;
  }

  if (textValue === "false" || textValue === "no" || textValue === "n" || textValue === "0") {
    return false;
  }

  validation(`${key} must be a boolean.`);
}

function importDate(value: string, key: string) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return dateOnly(value, key);
  }

  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/.exec(value);
  if (!match) {
    validation(`${key} must be a date.`);
  }

  const year = match[3].length === 2 ? `20${match[3]}` : match[3];
  return dateOnly(`${year}-${match[1].padStart(2, "0")}-${match[2].padStart(2, "0")}`, key);
}

async function importRows(rows: unknown[], importRow: (row: Body) => Promise<RowResult>) {
  if (rows.length > maxImportRows) {
    validation("A CSV import can include at most 1000 rows.");
  }

  const result: ImportResult = { created: 0, skipped: 0, errors: [] };
  for (let index = 0; index < rows.length; index += 1) {
    const rowNumber = index + 1;
    const row = rows[index];
    if (!isRecord(row)) {
      result.errors.push({ row: rowNumber, message: "Each row must be an object." });
      continue;
    }

    if (isBlank(row)) {
      continue;
    }

    try {
      const outcome = await importRow(row);
      if (outcome.kind === "skip") {
        result.skipped += 1;
      } else {
        result.created += 1;
        if (outcome.password) {
          result.passwords ??= [];
          result.passwords.push(outcome.password);
        }
      }
    } catch (error) {
      if (error instanceof ApiError && (error.status === 400 || error.status === 409)) {
        result.errors.push({ row: rowNumber, message: error.message });
        continue;
      }

      throw error;
    }
  }

  return result;
}

async function organizationByName(tx: Prisma.TransactionClient, tenantId: string, name: string) {
  return tx.organization.findFirst({
    where: { tenantId, name: { equals: name, mode: "insensitive" } },
    select: { id: true },
  });
}

export async function importPeople(access: Access, tenantId: string, rows: unknown[], emailUsers = false) {
  const { assertPeopleRolesMutable } = await import("@/lib/api/features/external-sync");
  await assertPeopleRolesMutable(tenantId);
  await access.requirePermission(tenantId, "import_people");
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { id: true },
  });
  if (!tenant) {
    validation("Tenant was not found.");
  }

  const seenEmails = new Set<string>();
  const result = await importRows(rows, async (row) => {
    const outcome = await transaction(async (tx) => {
      await lockTenant(tx, tenantId);
      const email = normalizeEmail(requiredText(row, "email"));
      const action = String(row._action ?? "").toLowerCase();
      const existing = await tx.user.findUnique({ where: { email }, select: { id: true } });
      if (action === "skip" || (action !== "merge" && (seenEmails.has(email) || existing))) {
        return { kind: "skip", email } as const;
      }
      if (action === "merge") {
        const firstName = personName(requiredText(row, "firstName"), "firstName");
        const lastName = personName(requiredText(row, "lastName"), "lastName");
        // Merge only updates people already in this tenant, and only accounts no other tenant shares.
        const match = await tx.user.findFirst({
          where: {
            ...(existing ? { id: existing.id } : { profile: { firstName, lastName } }),
            tenantMemberships: { some: { tenantId } },
          },
          select: {
            id: true,
            isSuperAdmin: true,
            profile: { select: { id: true } },
            _count: { select: { tenantMemberships: { where: { tenantId: { not: tenantId } } } } },
          },
        });
        if (match?.profile && !match.isSuperAdmin && match._count.tenantMemberships === 0) {
          await tx.userProfile.update({
            where: { userId: match.id },
            data: { firstName, lastName },
          });
        }
        return { kind: "skip", email } as const;
      }

      validation("Accounts are created in the auth service. This person must already have an account.");
    });
    if (outcome.email) {
      seenEmails.add(outcome.email);
    }

    return outcome;
  });
  if (emailUsers) {

    const org = await prisma.tenant.findUnique({ where: { id: tenantId }, select: { name: true, slug: true } });
    const tenantName = org?.name ?? "VolunTime";
    for (const item of result.passwords ?? []) {
      await sendEmail({
        to: item.email,
        tenantId,
        for: "Welcome",
        context: {
          tenant: { name: tenantName },
          user: { username: item.username, password: item.temporaryPassword },
          account: { url: appUrl("/login", org?.slug) },
        },
      }).catch(() => undefined);
    }
  }
  return { ...result, passwords: result.passwords ?? [] };
}

export async function importOrganizations(access: Access, tenantId: string, rows: unknown[]) {
  const { assertTenantGroupsMutable } = await import("@/lib/api/features/external-sync");
  await assertTenantGroupsMutable(tenantId);
  await access.requireTenantAdmin(tenantId);
  const seen = new Set<string>();
  const result = await importRows(rows, async (row) => {
    const outcome = await transaction(async (tx) => {
      await lockTenant(tx, tenantId);
      const name = requireName(requiredText(row, "name"));
      const key = name.toLowerCase();
      if (seen.has(key) || (await organizationByName(tx, tenantId, name))) {
        return { kind: "skip", name: key } as const;
      }

      await tx.organization.create({ data: { tenantId, name } });
      return { kind: "created", name: key } as const;
    });
    if (outcome.name) {
      seen.add(outcome.name);
    }

    return outcome;
  });
  return { created: result.created, skipped: result.skipped, errors: result.errors };
}

export async function importProjects(access: Access, tenantId: string, rows: unknown[]) {
  await access.requireTenantAdmin(tenantId);
  const ownerUserId = access.actorUserId;
  const seen = new Set<string>();
  const result = await importRows(rows, async (row) => {
    const outcome = await transaction(async (tx) => {
      await lockTenant(tx, tenantId);
      const title = requireName(requiredText(row, "title"), "title");
      const key = title.toLowerCase();
      const existing = await tx.project.findFirst({
        where: { tenantId, title: { equals: title, mode: "insensitive" } },
        select: { id: true },
      });
      if (seen.has(key) || existing) {
        return { kind: "skip", name: key } as const;
      }

      const accessType: AccessType = text(row, "accessType") ? normalizeAccessType(enumWord(text(row, "accessType") ?? "")) : "Public";
      const projectType: ProjectType = text(row, "projectType")
        ? normalizeProjectType(enumWord(text(row, "projectType") ?? ""))
        : "Project";
      const organizationName = text(row, "organization");
      if (accessType === "Organization" && !organizationName) {
        validation("organization is required when accessType is Organization.");
      }

      if (accessType !== "Organization" && organizationName) {
        validation("organization must be empty when accessType is Public or Private.");
      }

      const organization = organizationName ? await organizationByName(tx, tenantId, requireName(organizationName, "organization")) : null;
      if (organizationName && !organization) {
        validation("organization was not found.");
      }

      const startText = text(row, "startDate");
      const endText = text(row, "endDate");
      const startDate = startText ? importDate(startText, "startDate") : null;
      const endDate = endText ? importDate(endText, "endDate") : null;
      if (startDate && endDate && endDate < startDate) {
        validation("endDate must be on or after startDate.");
      }

      const activeText = text(row, "isActive");
      await tx.project.create({
        data: {
          tenantId,
          organizationId: organization?.id ?? null,
          ownerUserId,
          title,
          description: description(text(row, "description")),
          accessType,
          projectType,
          startDate,
          endDate,
          isActive: activeText ? importBool(activeText, "isActive") : true,
        },
      });
      return { kind: "created", name: key } as const;
    });
    if (outcome.name) {
      seen.add(outcome.name);
    }

    return outcome;
  });
  return { created: result.created, skipped: result.skipped, errors: result.errors };
}
