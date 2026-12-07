// Legacy Prisma 6 client. Sign-in uses lib/adapter.ts and the shared auth namespace.
import { PrismaClient } from "@/src/generated/prisma";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
