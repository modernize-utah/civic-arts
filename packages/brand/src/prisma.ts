import { PrismaClient } from "./generated/prisma";

const globalForPrisma = globalThis as unknown as { brandPrisma?: PrismaClient };

let prismaClient: PrismaClient | undefined;

function client() {
  if (prismaClient) return prismaClient;
  const url = process.env.VOLUNTIME_DATABASE_URL ?? process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  prismaClient =
    globalForPrisma.brandPrisma ??
    new PrismaClient({
      datasources: { db: { url } },
    });
  if (process.env.NODE_ENV !== "production") globalForPrisma.brandPrisma = prismaClient;
  return prismaClient;
}

export const prisma = new Proxy({} as PrismaClient, {
  get(_target, property) {
    const value = client()[property as keyof PrismaClient];
    return typeof value === "function" ? (value as (...args: unknown[]) => unknown).bind(client()) : value;
  },
});
