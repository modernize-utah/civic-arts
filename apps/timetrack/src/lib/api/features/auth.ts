import { type Access, type Account, accountInclude } from "@/lib/api/access";
import { type Db, transaction } from "@/lib/api/db";
import { forbidden, notFound, unauthorized, validation } from "@/lib/api/errors";
import {
  assertTimezone,
  type Body,
  has,
  limited,
  normalizeEmail,
  normalizeUsername,
  optionalString,
  personName,
  requireString,
} from "@/lib/api/json";
import { consumeRateLimit, minute } from "@/lib/api/rate-limit";
import { prisma } from "@/lib/prisma";
import {
  hashCode,
  randomCode,
  refreshReuseMs,
  refreshTokenMs,
  signAccessToken,
} from "@/lib/api/security";
import { userJson } from "@/lib/api/features/users";

export type SignUpRequest = {
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  displayName: string | null;
  timezone: string;
  phone: string | null;
};

export function parseSignUp(body: Body): SignUpRequest {
  const username = normalizeUsername(requireString(body, "username"));
  const email = normalizeEmail(requireString(body, "email"));
  const firstName = personName(requireString(body, "firstName"), "firstName");
  const lastName = personName(requireString(body, "lastName"), "lastName");
  const displayName = has(body, "displayName") ? limited(body, "displayName", 100, "displayName is required.") : null;
  let timezone = "UTC";
  const zone = optionalString(body, "timezone");
  if (zone && zone.trim()) {
    timezone = zone.trim();
    assertTimezone(timezone);
  }

  const phone = has(body, "phone") ? limited(body, "phone", 40, "phone is required.") : null;
  return { username, email, firstName, lastName, displayName, timezone, phone };
}

export type LogInRequest = { username: string; password: string };

export function parseLogIn(body: Body): LogInRequest {
  return {
    username: normalizeUsername(requireString(body, "username")),
    password: requireString(body, "password"),
  };
}

export type RefreshTokenRequest = { refreshToken: string };

export function parseRefreshToken(body: Body): RefreshTokenRequest {
  return { refreshToken: requireString(body, "refreshToken") };
}

export type DevSessionRequest = {
  username: string | null;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  displayName: string | null;
  timezone: string;
  phone: string | null;
};

export function parseDevSession(body: Body): DevSessionRequest {
  const username = body.username === undefined ? null : normalizeUsername(requireString(body, "username"));
  const email = body.email === undefined ? null : normalizeEmail(requireString(body, "email"));
  if (!username && !email) {
    validation("username or email is required.");
  }

  let timezone = "UTC";
  const zone = optionalString(body, "timezone");
  if (zone && zone.trim()) {
    timezone = zone.trim();
    assertTimezone(timezone);
  }

  return {
    username,
    email,
    firstName: body.firstName === undefined ? null : personName(requireString(body, "firstName"), "firstName"),
    lastName: body.lastName === undefined ? null : personName(requireString(body, "lastName"), "lastName"),
    displayName: body.displayName === undefined ? null : limited(body, "displayName", 100, "displayName is required."),
    timezone,
    phone: body.phone === undefined ? null : limited(body, "phone", 40, "phone is required."),
  };
}

async function issueSession(user: Account, db: Db = prisma) {
  const { accessToken, expiresAt } = await signAccessToken(user);
  const refreshToken = randomCode();
  await db.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: hashCode(refreshToken),
      expiresAt: new Date(Date.now() + refreshTokenMs),
    },
  });
  return { accessToken, refreshToken, expiresAt: expiresAt.toISOString(), user: userJson(user) };
}

/** The caller's public IP, when known, for rate limits. */
export type ClientContext = { ip?: string | null };

export async function signUp(
  request: SignUpRequest,
  options?: { invitationEmail?: string; tenantSlug?: string | null } & ClientContext,
): Promise<never> {
  if (options?.ip) {
    await consumeRateLimit({ key: `signup:ip:${options.ip}`, limit: 20, windowMs: 60 * minute });
  }

  const invitationEmail = options?.invitationEmail;
  if (invitationEmail && invitationEmail !== request.email) {
    validation("Use the email address the invitation was sent to.");
  }

  const tenantSlug = options?.tenantSlug?.trim().toLowerCase() || null;
  if (tenantSlug && !invitationEmail) {
    const pinned = await prisma.tenant.findFirst({ where: { slug: tenantSlug }, select: { id: true } });
    if (!pinned) {
      notFound();
    }
    forbidden();
  }

  unauthorized("Create an account in the auth service.");
}

export async function signInFromAuthority(input: { subject: string; email: string; name: string }) {
  const email = normalizeEmail(input.email);
  const existing = await prisma.user.findFirst({
    where: { OR: [{ externalId: input.subject }, { email }] },
    include: accountInclude,
  });
  if (existing) {
    const user =
      existing.externalId === input.subject
        ? existing
        : await prisma.user.update({
            where: { id: existing.id },
            data: { externalId: input.subject },
            include: accountInclude,
          });
    return issueSession(user);
  }
  unauthorized("This account is not in Time Track. Accounts are created in the auth service.");
}

export async function logIn(_request: LogInRequest, _options?: ClientContext): Promise<never> {
  unauthorized("Sign in through the auth service.");
}

/** Local-only helper for HTTP tests. Creates the person when email and username are both sent. */
export async function createDevSession(request: DevSessionRequest) {
  if (process.env.APP_ENV?.trim().toLowerCase() !== "local") {
    notFound();
  }

  let user = await prisma.user.findFirst({
    where: request.username ? { username: request.username } : { email: request.email! },
    include: accountInclude,
  });

  if (!user && request.username && request.email) {
    const firstName = request.firstName ?? "Ada";
    const lastName = request.lastName ?? "Lovelace";
    user = await prisma.user.create({
      data: {
        name: `${firstName} ${lastName}`.trim(),
        email: request.email,
        username: request.username,
        profile: {
          create: {
            firstName,
            lastName,
            displayName: request.displayName,
            timezone: request.timezone,
            phone: request.phone,
          },
        },
      },
      include: accountInclude,
    });
  }

  if (!user) {
    unauthorized("No such user.");
  }

  return issueSession(user);
}

export async function refresh(request: RefreshTokenRequest) {
  const tokenHash = hashCode(request.refreshToken);
  return transaction(async (tx) => {
    const now = new Date();
    const claimed = await tx.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null, expiresAt: { gt: now } },
      data: { revokedAt: now },
    });
    const token = await tx.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: { include: accountInclude } },
    });
    if (!token || token.expiresAt <= now) {
      unauthorized();
    }

    const rotatedRecently =
      token.revokedAt !== null && now.getTime() - token.revokedAt.getTime() <= refreshReuseMs;
    if (claimed.count === 0 && !rotatedRecently) {
      unauthorized();
    }

    return issueSession(token.user, tx);
  });
}

export async function logOut(access: Access, request: RefreshTokenRequest) {
  const now = new Date();
  await prisma.refreshToken.updateMany({
    where: { tokenHash: hashCode(request.refreshToken), userId: access.caller.id, expiresAt: { gt: now } },
    data: { revokedAt: now, expiresAt: now },
  });
  return { ok: true };
}
