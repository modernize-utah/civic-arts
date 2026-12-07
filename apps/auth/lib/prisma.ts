// Legacy Prisma 6 client. Sign-in uses lib/adapter.ts and the shared auth namespace.
import { PrismaClient } from "@/src/generated/prisma";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

let prismaClient: PrismaClient | undefined;

function client() {
  if (prismaClient) return prismaClient;
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
  prismaClient = globalForPrisma.prisma ?? new PrismaClient();
  if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prismaClient;
  return prismaClient;
}

export const prisma = new Proxy({} as PrismaClient, {
  get(_target, property) {
    const value = client()[property as keyof PrismaClient];
    return typeof value === "function" ? (value as (...args: unknown[]) => unknown).bind(client()) : value;
  },
});
