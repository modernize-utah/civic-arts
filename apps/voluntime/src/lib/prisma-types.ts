type Delegate = {
  findMany: (args?: any) => Promise<any[]>;
  findFirst: (args?: any) => Promise<any>;
  findUnique: (args?: any) => Promise<any>;
  findUniqueOrThrow: (args?: any) => Promise<any>;
  create: (args?: any) => Promise<any>;
  createMany: (args?: any) => Promise<any>;
  update: (args?: any) => Promise<any>;
  updateMany: (args?: any) => Promise<any>;
  upsert: (args?: any) => Promise<any>;
  delete: (args?: any) => Promise<any>;
  deleteMany: (args?: any) => Promise<any>;
  count: (args?: any) => Promise<number>;
  groupBy: (args?: any) => Promise<any[]>;
  aggregate: (args?: any) => Promise<any>;
};

export type PrismaClient = {
  $transaction: <T>(run: (tx: PrismaClient) => Promise<T>) => Promise<T>;
  $queryRaw: <T = any[]>(strings: TemplateStringsArray, ...values: unknown[]) => Promise<T>;
  $executeRaw: (strings: TemplateStringsArray, ...values: unknown[]) => Promise<number>;
  $disconnect: () => Promise<void>;
} & Record<string, Delegate>;

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

// Mirrors the generated client's `Prisma` namespace so existing imports keep compiling.
// eslint-disable-next-line @typescript-eslint/no-namespace
export namespace Prisma {
  export type JsonValue = Json;
  export type InputJsonValue = Json;
  export type Decimal = string | number;
  export type TransactionClient = PrismaClient;
  export type UserGetPayload<_Args = unknown> = any;
  export type TenantGetPayload<_Args = unknown> = any;
  export type EmailTemplateGetPayload<_Args = unknown> = any;
  export type UserTimeEntryGetPayload<_Args = unknown> = any;
  export type VolunteerSignupGetPayload<_Args = unknown> = any;
  export type InvitationGetPayload<_Args = unknown> = any;
  export type FeedbackGetPayload<_Args = unknown> = any;
  export type FeedbackActionGetPayload<_Args = unknown> = any;
  export type MemberConnectionGetPayload<_Args = unknown> = any;
  export type ProjectGetPayload<_Args = unknown> = any;
  export type CollectiveTimeEntryGetPayload<_Args = unknown> = any;
  export type UserTimeEntryWhereInput = Record<string, any>;
  export type TenantWhereInput = Record<string, any>;
  export type InvitationWhereInput = Record<string, any>;
  export type FeedbackWhereInput = Record<string, any>;
  export type FeedbackOrderByWithRelationInput = Record<string, any>;
  export type ProjectWhereInput = Record<string, any>;
  export type CollectiveTimeEntryWhereInput = Record<string, any>;
  export type VolunteerNeedOrderByWithRelationInput = Record<string, any>;
}
