import { PrismaClient } from "./generated/prisma";

const globalForPrisma = globalThis as unknown as { portalPrisma?: PrismaClient };

export const prisma = globalForPrisma.portalPrisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.portalPrisma = prisma;
