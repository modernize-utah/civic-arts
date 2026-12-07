import { PrismaClient } from "./generated/prisma";

const globalForPrisma = globalThis as unknown as { brandPrisma?: PrismaClient };

export const prisma =
  globalForPrisma.brandPrisma ??
  new PrismaClient({
    datasources: { db: { url: process.env.VOLUNTIME_DATABASE_URL ?? process.env.DATABASE_URL } },
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.brandPrisma = prisma;
