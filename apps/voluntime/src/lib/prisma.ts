import type { PrismaClient } from "@/lib/prisma-types";
import { sharedClient } from "@/lib/shared-prisma";

export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, property) {
    const client = sharedClient() as unknown as PrismaClient;
    const value = client[property as keyof PrismaClient];
    return typeof value === "function" ? (value as (...args: unknown[]) => unknown).bind(client) : value;
  },
});
