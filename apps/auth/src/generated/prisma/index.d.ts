
/**
 * Client
**/

import * as runtime from './runtime/library.js';
import $Types = runtime.Types // general types
import $Public = runtime.Types.Public
import $Utils = runtime.Types.Utils
import $Extensions = runtime.Types.Extensions
import $Result = runtime.Types.Result

export type PrismaPromise<T> = $Public.PrismaPromise<T>


/**
 * Model User
 * 
 */
export type User = $Result.DefaultSelection<Prisma.$UserPayload>
/**
 * Model Session
 * 
 */
export type Session = $Result.DefaultSelection<Prisma.$SessionPayload>
/**
 * Model Account
 * 
 */
export type Account = $Result.DefaultSelection<Prisma.$AccountPayload>
/**
 * Model Verification
 * 
 */
export type Verification = $Result.DefaultSelection<Prisma.$VerificationPayload>
/**
 * Model jwks
 * 
 */
export type jwks = $Result.DefaultSelection<Prisma.$jwksPayload>
/**
 * Model oauthClient
 * 
 */
export type oauthClient = $Result.DefaultSelection<Prisma.$oauthClientPayload>
/**
 * Model oauthResource
 * 
 */
export type oauthResource = $Result.DefaultSelection<Prisma.$oauthResourcePayload>
/**
 * Model oauthClientResource
 * 
 */
export type oauthClientResource = $Result.DefaultSelection<Prisma.$oauthClientResourcePayload>
/**
 * Model oauthRefreshToken
 * 
 */
export type oauthRefreshToken = $Result.DefaultSelection<Prisma.$oauthRefreshTokenPayload>
/**
 * Model oauthAccessToken
 * 
 */
export type oauthAccessToken = $Result.DefaultSelection<Prisma.$oauthAccessTokenPayload>
/**
 * Model oauthConsent
 * 
 */
export type oauthConsent = $Result.DefaultSelection<Prisma.$oauthConsentPayload>
/**
 * Model oauthClientAssertion
 * 
 */
export type oauthClientAssertion = $Result.DefaultSelection<Prisma.$oauthClientAssertionPayload>

/**
 * ##  Prisma Client ʲˢ
 *
 * Type-safe database client for TypeScript & Node.js
 * @example
 * ```
 * const prisma = new PrismaClient()
 * // Fetch zero or more Users
 * const users = await prisma.user.findMany()
 * ```
 *
 *
 * Read more in our [docs](https://www.prisma.io/docs/reference/tools-and-interfaces/prisma-client).
 */
export class PrismaClient<
  ClientOptions extends Prisma.PrismaClientOptions = Prisma.PrismaClientOptions,
  const U = 'log' extends keyof ClientOptions ? ClientOptions['log'] extends Array<Prisma.LogLevel | Prisma.LogDefinition> ? Prisma.GetEvents<ClientOptions['log']> : never : never,
  ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs
> {
  [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['other'] }

    /**
   * ##  Prisma Client ʲˢ
   *
   * Type-safe database client for TypeScript & Node.js
   * @example
   * ```
   * const prisma = new PrismaClient()
   * // Fetch zero or more Users
   * const users = await prisma.user.findMany()
   * ```
   *
   *
   * Read more in our [docs](https://www.prisma.io/docs/reference/tools-and-interfaces/prisma-client).
   */

  constructor(optionsArg ?: Prisma.Subset<ClientOptions, Prisma.PrismaClientOptions>);
  $on<V extends U>(eventType: V, callback: (event: V extends 'query' ? Prisma.QueryEvent : Prisma.LogEvent) => void): PrismaClient;

  /**
   * Connect with the database
   */
  $connect(): $Utils.JsPromise<void>;

  /**
   * Disconnect from the database
   */
  $disconnect(): $Utils.JsPromise<void>;

/**
   * Executes a prepared raw query and returns the number of affected rows.
   * @example
   * ```
   * const result = await prisma.$executeRaw`UPDATE User SET cool = ${true} WHERE email = ${'user@email.com'};`
   * ```
   *
   * Read more in our [docs](https://www.prisma.io/docs/reference/tools-and-interfaces/prisma-client/raw-database-access).
   */
  $executeRaw<T = unknown>(query: TemplateStringsArray | Prisma.Sql, ...values: any[]): Prisma.PrismaPromise<number>;

  /**
   * Executes a raw query and returns the number of affected rows.
   * Susceptible to SQL injections, see documentation.
   * @example
   * ```
   * const result = await prisma.$executeRawUnsafe('UPDATE User SET cool = $1 WHERE email = $2 ;', true, 'user@email.com')
   * ```
   *
   * Read more in our [docs](https://www.prisma.io/docs/reference/tools-and-interfaces/prisma-client/raw-database-access).
   */
  $executeRawUnsafe<T = unknown>(query: string, ...values: any[]): Prisma.PrismaPromise<number>;

  /**
   * Performs a prepared raw query and returns the `SELECT` data.
   * @example
   * ```
   * const result = await prisma.$queryRaw`SELECT * FROM User WHERE id = ${1} OR email = ${'user@email.com'};`
   * ```
   *
   * Read more in our [docs](https://www.prisma.io/docs/reference/tools-and-interfaces/prisma-client/raw-database-access).
   */
  $queryRaw<T = unknown>(query: TemplateStringsArray | Prisma.Sql, ...values: any[]): Prisma.PrismaPromise<T>;

  /**
   * Performs a raw query and returns the `SELECT` data.
   * Susceptible to SQL injections, see documentation.
   * @example
   * ```
   * const result = await prisma.$queryRawUnsafe('SELECT * FROM User WHERE id = $1 OR email = $2;', 1, 'user@email.com')
   * ```
   *
   * Read more in our [docs](https://www.prisma.io/docs/reference/tools-and-interfaces/prisma-client/raw-database-access).
   */
  $queryRawUnsafe<T = unknown>(query: string, ...values: any[]): Prisma.PrismaPromise<T>;


  /**
   * Allows the running of a sequence of read/write operations that are guaranteed to either succeed or fail as a whole.
   * @example
   * ```
   * const [george, bob, alice] = await prisma.$transaction([
   *   prisma.user.create({ data: { name: 'George' } }),
   *   prisma.user.create({ data: { name: 'Bob' } }),
   *   prisma.user.create({ data: { name: 'Alice' } }),
   * ])
   * ```
   * 
   * Read more in our [docs](https://www.prisma.io/docs/concepts/components/prisma-client/transactions).
   */
  $transaction<P extends Prisma.PrismaPromise<any>[]>(arg: [...P], options?: { isolationLevel?: Prisma.TransactionIsolationLevel }): $Utils.JsPromise<runtime.Types.Utils.UnwrapTuple<P>>

  $transaction<R>(fn: (prisma: Omit<PrismaClient, runtime.ITXClientDenyList>) => $Utils.JsPromise<R>, options?: { maxWait?: number, timeout?: number, isolationLevel?: Prisma.TransactionIsolationLevel }): $Utils.JsPromise<R>


  $extends: $Extensions.ExtendsHook<"extends", Prisma.TypeMapCb<ClientOptions>, ExtArgs, $Utils.Call<Prisma.TypeMapCb<ClientOptions>, {
    extArgs: ExtArgs
  }>>

      /**
   * `prisma.user`: Exposes CRUD operations for the **User** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more Users
    * const users = await prisma.user.findMany()
    * ```
    */
  get user(): Prisma.UserDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.session`: Exposes CRUD operations for the **Session** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more Sessions
    * const sessions = await prisma.session.findMany()
    * ```
    */
  get session(): Prisma.SessionDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.account`: Exposes CRUD operations for the **Account** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more Accounts
    * const accounts = await prisma.account.findMany()
    * ```
    */
  get account(): Prisma.AccountDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.verification`: Exposes CRUD operations for the **Verification** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more Verifications
    * const verifications = await prisma.verification.findMany()
    * ```
    */
  get verification(): Prisma.VerificationDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.jwks`: Exposes CRUD operations for the **jwks** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more Jwks
    * const jwks = await prisma.jwks.findMany()
    * ```
    */
  get jwks(): Prisma.jwksDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.oauthClient`: Exposes CRUD operations for the **oauthClient** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more OauthClients
    * const oauthClients = await prisma.oauthClient.findMany()
    * ```
    */
  get oauthClient(): Prisma.oauthClientDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.oauthResource`: Exposes CRUD operations for the **oauthResource** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more OauthResources
    * const oauthResources = await prisma.oauthResource.findMany()
    * ```
    */
  get oauthResource(): Prisma.oauthResourceDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.oauthClientResource`: Exposes CRUD operations for the **oauthClientResource** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more OauthClientResources
    * const oauthClientResources = await prisma.oauthClientResource.findMany()
    * ```
    */
  get oauthClientResource(): Prisma.oauthClientResourceDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.oauthRefreshToken`: Exposes CRUD operations for the **oauthRefreshToken** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more OauthRefreshTokens
    * const oauthRefreshTokens = await prisma.oauthRefreshToken.findMany()
    * ```
    */
  get oauthRefreshToken(): Prisma.oauthRefreshTokenDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.oauthAccessToken`: Exposes CRUD operations for the **oauthAccessToken** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more OauthAccessTokens
    * const oauthAccessTokens = await prisma.oauthAccessToken.findMany()
    * ```
    */
  get oauthAccessToken(): Prisma.oauthAccessTokenDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.oauthConsent`: Exposes CRUD operations for the **oauthConsent** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more OauthConsents
    * const oauthConsents = await prisma.oauthConsent.findMany()
    * ```
    */
  get oauthConsent(): Prisma.oauthConsentDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.oauthClientAssertion`: Exposes CRUD operations for the **oauthClientAssertion** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more OauthClientAssertions
    * const oauthClientAssertions = await prisma.oauthClientAssertion.findMany()
    * ```
    */
  get oauthClientAssertion(): Prisma.oauthClientAssertionDelegate<ExtArgs, ClientOptions>;
}

export namespace Prisma {
  export import DMMF = runtime.DMMF

  export type PrismaPromise<T> = $Public.PrismaPromise<T>

  /**
   * Validator
   */
  export import validator = runtime.Public.validator

  /**
   * Prisma Errors
   */
  export import PrismaClientKnownRequestError = runtime.PrismaClientKnownRequestError
  export import PrismaClientUnknownRequestError = runtime.PrismaClientUnknownRequestError
  export import PrismaClientRustPanicError = runtime.PrismaClientRustPanicError
  export import PrismaClientInitializationError = runtime.PrismaClientInitializationError
  export import PrismaClientValidationError = runtime.PrismaClientValidationError

  /**
   * Re-export of sql-template-tag
   */
  export import sql = runtime.sqltag
  export import empty = runtime.empty
  export import join = runtime.join
  export import raw = runtime.raw
  export import Sql = runtime.Sql



  /**
   * Decimal.js
   */
  export import Decimal = runtime.Decimal

  export type DecimalJsLike = runtime.DecimalJsLike

  /**
   * Metrics
   */
  export type Metrics = runtime.Metrics
  export type Metric<T> = runtime.Metric<T>
  export type MetricHistogram = runtime.MetricHistogram
  export type MetricHistogramBucket = runtime.MetricHistogramBucket

  /**
  * Extensions
  */
  export import Extension = $Extensions.UserArgs
  export import getExtensionContext = runtime.Extensions.getExtensionContext
  export import Args = $Public.Args
  export import Payload = $Public.Payload
  export import Result = $Public.Result
  export import Exact = $Public.Exact

  /**
   * Prisma Client JS version: 6.19.3
   * Query Engine version: c2990dca591cba766e3b7ef5d9e8a84796e47ab7
   */
  export type PrismaVersion = {
    client: string
  }

  export const prismaVersion: PrismaVersion

  /**
   * Utility Types
   */


  export import Bytes = runtime.Bytes
  export import JsonObject = runtime.JsonObject
  export import JsonArray = runtime.JsonArray
  export import JsonValue = runtime.JsonValue
  export import InputJsonObject = runtime.InputJsonObject
  export import InputJsonArray = runtime.InputJsonArray
  export import InputJsonValue = runtime.InputJsonValue

  /**
   * Types of the values used to represent different kinds of `null` values when working with JSON fields.
   *
   * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
   */
  namespace NullTypes {
    /**
    * Type of `Prisma.DbNull`.
    *
    * You cannot use other instances of this class. Please use the `Prisma.DbNull` value.
    *
    * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
    */
    class DbNull {
      private DbNull: never
      private constructor()
    }

    /**
    * Type of `Prisma.JsonNull`.
    *
    * You cannot use other instances of this class. Please use the `Prisma.JsonNull` value.
    *
    * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
    */
    class JsonNull {
      private JsonNull: never
      private constructor()
    }

    /**
    * Type of `Prisma.AnyNull`.
    *
    * You cannot use other instances of this class. Please use the `Prisma.AnyNull` value.
    *
    * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
    */
    class AnyNull {
      private AnyNull: never
      private constructor()
    }
  }

  /**
   * Helper for filtering JSON entries that have `null` on the database (empty on the db)
   *
   * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
   */
  export const DbNull: NullTypes.DbNull

  /**
   * Helper for filtering JSON entries that have JSON `null` values (not empty on the db)
   *
   * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
   */
  export const JsonNull: NullTypes.JsonNull

  /**
   * Helper for filtering JSON entries that are `Prisma.DbNull` or `Prisma.JsonNull`
   *
   * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
   */
  export const AnyNull: NullTypes.AnyNull

  type SelectAndInclude = {
    select: any
    include: any
  }

  type SelectAndOmit = {
    select: any
    omit: any
  }

  /**
   * Get the type of the value, that the Promise holds.
   */
  export type PromiseType<T extends PromiseLike<any>> = T extends PromiseLike<infer U> ? U : T;

  /**
   * Get the return type of a function which returns a Promise.
   */
  export type PromiseReturnType<T extends (...args: any) => $Utils.JsPromise<any>> = PromiseType<ReturnType<T>>

  /**
   * From T, pick a set of properties whose keys are in the union K
   */
  type Prisma__Pick<T, K extends keyof T> = {
      [P in K]: T[P];
  };


  export type Enumerable<T> = T | Array<T>;

  export type RequiredKeys<T> = {
    [K in keyof T]-?: {} extends Prisma__Pick<T, K> ? never : K
  }[keyof T]

  export type TruthyKeys<T> = keyof {
    [K in keyof T as T[K] extends false | undefined | null ? never : K]: K
  }

  export type TrueKeys<T> = TruthyKeys<Prisma__Pick<T, RequiredKeys<T>>>

  /**
   * Subset
   * @desc From `T` pick properties that exist in `U`. Simple version of Intersection
   */
  export type Subset<T, U> = {
    [key in keyof T]: key extends keyof U ? T[key] : never;
  };

  /**
   * SelectSubset
   * @desc From `T` pick properties that exist in `U`. Simple version of Intersection.
   * Additionally, it validates, if both select and include are present. If the case, it errors.
   */
  export type SelectSubset<T, U> = {
    [key in keyof T]: key extends keyof U ? T[key] : never
  } &
    (T extends SelectAndInclude
      ? 'Please either choose `select` or `include`.'
      : T extends SelectAndOmit
        ? 'Please either choose `select` or `omit`.'
        : {})

  /**
   * Subset + Intersection
   * @desc From `T` pick properties that exist in `U` and intersect `K`
   */
  export type SubsetIntersection<T, U, K> = {
    [key in keyof T]: key extends keyof U ? T[key] : never
  } &
    K

  type Without<T, U> = { [P in Exclude<keyof T, keyof U>]?: never };

  /**
   * XOR is needed to have a real mutually exclusive union type
   * https://stackoverflow.com/questions/42123407/does-typescript-support-mutually-exclusive-types
   */
  type XOR<T, U> =
    T extends object ?
    U extends object ?
      (Without<T, U> & U) | (Without<U, T> & T)
    : U : T


  /**
   * Is T a Record?
   */
  type IsObject<T extends any> = T extends Array<any>
  ? False
  : T extends Date
  ? False
  : T extends Uint8Array
  ? False
  : T extends BigInt
  ? False
  : T extends object
  ? True
  : False


  /**
   * If it's T[], return T
   */
  export type UnEnumerate<T extends unknown> = T extends Array<infer U> ? U : T

  /**
   * From ts-toolbelt
   */

  type __Either<O extends object, K extends Key> = Omit<O, K> &
    {
      // Merge all but K
      [P in K]: Prisma__Pick<O, P & keyof O> // With K possibilities
    }[K]

  type EitherStrict<O extends object, K extends Key> = Strict<__Either<O, K>>

  type EitherLoose<O extends object, K extends Key> = ComputeRaw<__Either<O, K>>

  type _Either<
    O extends object,
    K extends Key,
    strict extends Boolean
  > = {
    1: EitherStrict<O, K>
    0: EitherLoose<O, K>
  }[strict]

  type Either<
    O extends object,
    K extends Key,
    strict extends Boolean = 1
  > = O extends unknown ? _Either<O, K, strict> : never

  export type Union = any

  type PatchUndefined<O extends object, O1 extends object> = {
    [K in keyof O]: O[K] extends undefined ? At<O1, K> : O[K]
  } & {}

  /** Helper Types for "Merge" **/
  export type IntersectOf<U extends Union> = (
    U extends unknown ? (k: U) => void : never
  ) extends (k: infer I) => void
    ? I
    : never

  export type Overwrite<O extends object, O1 extends object> = {
      [K in keyof O]: K extends keyof O1 ? O1[K] : O[K];
  } & {};

  type _Merge<U extends object> = IntersectOf<Overwrite<U, {
      [K in keyof U]-?: At<U, K>;
  }>>;

  type Key = string | number | symbol;
  type AtBasic<O extends object, K extends Key> = K extends keyof O ? O[K] : never;
  type AtStrict<O extends object, K extends Key> = O[K & keyof O];
  type AtLoose<O extends object, K extends Key> = O extends unknown ? AtStrict<O, K> : never;
  export type At<O extends object, K extends Key, strict extends Boolean = 1> = {
      1: AtStrict<O, K>;
      0: AtLoose<O, K>;
  }[strict];

  export type ComputeRaw<A extends any> = A extends Function ? A : {
    [K in keyof A]: A[K];
  } & {};

  export type OptionalFlat<O> = {
    [K in keyof O]?: O[K];
  } & {};

  type _Record<K extends keyof any, T> = {
    [P in K]: T;
  };

  // cause typescript not to expand types and preserve names
  type NoExpand<T> = T extends unknown ? T : never;

  // this type assumes the passed object is entirely optional
  type AtLeast<O extends object, K extends string> = NoExpand<
    O extends unknown
    ? | (K extends keyof O ? { [P in K]: O[P] } & O : O)
      | {[P in keyof O as P extends K ? P : never]-?: O[P]} & O
    : never>;

  type _Strict<U, _U = U> = U extends unknown ? U & OptionalFlat<_Record<Exclude<Keys<_U>, keyof U>, never>> : never;

  export type Strict<U extends object> = ComputeRaw<_Strict<U>>;
  /** End Helper Types for "Merge" **/

  export type Merge<U extends object> = ComputeRaw<_Merge<Strict<U>>>;

  /**
  A [[Boolean]]
  */
  export type Boolean = True | False

  // /**
  // 1
  // */
  export type True = 1

  /**
  0
  */
  export type False = 0

  export type Not<B extends Boolean> = {
    0: 1
    1: 0
  }[B]

  export type Extends<A1 extends any, A2 extends any> = [A1] extends [never]
    ? 0 // anything `never` is false
    : A1 extends A2
    ? 1
    : 0

  export type Has<U extends Union, U1 extends Union> = Not<
    Extends<Exclude<U1, U>, U1>
  >

  export type Or<B1 extends Boolean, B2 extends Boolean> = {
    0: {
      0: 0
      1: 1
    }
    1: {
      0: 1
      1: 1
    }
  }[B1][B2]

  export type Keys<U extends Union> = U extends unknown ? keyof U : never

  type Cast<A, B> = A extends B ? A : B;

  export const type: unique symbol;



  /**
   * Used by group by
   */

  export type GetScalarType<T, O> = O extends object ? {
    [P in keyof T]: P extends keyof O
      ? O[P]
      : never
  } : never

  type FieldPaths<
    T,
    U = Omit<T, '_avg' | '_sum' | '_count' | '_min' | '_max'>
  > = IsObject<T> extends True ? U : T

  type GetHavingFields<T> = {
    [K in keyof T]: Or<
      Or<Extends<'OR', K>, Extends<'AND', K>>,
      Extends<'NOT', K>
    > extends True
      ? // infer is only needed to not hit TS limit
        // based on the brilliant idea of Pierre-Antoine Mills
        // https://github.com/microsoft/TypeScript/issues/30188#issuecomment-478938437
        T[K] extends infer TK
        ? GetHavingFields<UnEnumerate<TK> extends object ? Merge<UnEnumerate<TK>> : never>
        : never
      : {} extends FieldPaths<T[K]>
      ? never
      : K
  }[keyof T]

  /**
   * Convert tuple to union
   */
  type _TupleToUnion<T> = T extends (infer E)[] ? E : never
  type TupleToUnion<K extends readonly any[]> = _TupleToUnion<K>
  type MaybeTupleToUnion<T> = T extends any[] ? TupleToUnion<T> : T

  /**
   * Like `Pick`, but additionally can also accept an array of keys
   */
  type PickEnumerable<T, K extends Enumerable<keyof T> | keyof T> = Prisma__Pick<T, MaybeTupleToUnion<K>>

  /**
   * Exclude all keys with underscores
   */
  type ExcludeUnderscoreKeys<T extends string> = T extends `_${string}` ? never : T


  export type FieldRef<Model, FieldType> = runtime.FieldRef<Model, FieldType>

  type FieldRefInputType<Model, FieldType> = Model extends never ? never : FieldRef<Model, FieldType>


  export const ModelName: {
    User: 'User',
    Session: 'Session',
    Account: 'Account',
    Verification: 'Verification',
    jwks: 'jwks',
    oauthClient: 'oauthClient',
    oauthResource: 'oauthResource',
    oauthClientResource: 'oauthClientResource',
    oauthRefreshToken: 'oauthRefreshToken',
    oauthAccessToken: 'oauthAccessToken',
    oauthConsent: 'oauthConsent',
    oauthClientAssertion: 'oauthClientAssertion'
  };

  export type ModelName = (typeof ModelName)[keyof typeof ModelName]


  export type Datasources = {
    db?: Datasource
  }

  interface TypeMapCb<ClientOptions = {}> extends $Utils.Fn<{extArgs: $Extensions.InternalArgs }, $Utils.Record<string, any>> {
    returns: Prisma.TypeMap<this['params']['extArgs'], ClientOptions extends { omit: infer OmitOptions } ? OmitOptions : {}>
  }

  export type TypeMap<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> = {
    globalOmitOptions: {
      omit: GlobalOmitOptions
    }
    meta: {
      modelProps: "user" | "session" | "account" | "verification" | "jwks" | "oauthClient" | "oauthResource" | "oauthClientResource" | "oauthRefreshToken" | "oauthAccessToken" | "oauthConsent" | "oauthClientAssertion"
      txIsolationLevel: Prisma.TransactionIsolationLevel
    }
    model: {
      User: {
        payload: Prisma.$UserPayload<ExtArgs>
        fields: Prisma.UserFieldRefs
        operations: {
          findUnique: {
            args: Prisma.UserFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UserPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.UserFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UserPayload>
          }
          findFirst: {
            args: Prisma.UserFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UserPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.UserFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UserPayload>
          }
          findMany: {
            args: Prisma.UserFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UserPayload>[]
          }
          create: {
            args: Prisma.UserCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UserPayload>
          }
          createMany: {
            args: Prisma.UserCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.UserCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UserPayload>[]
          }
          delete: {
            args: Prisma.UserDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UserPayload>
          }
          update: {
            args: Prisma.UserUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UserPayload>
          }
          deleteMany: {
            args: Prisma.UserDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.UserUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.UserUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UserPayload>[]
          }
          upsert: {
            args: Prisma.UserUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UserPayload>
          }
          aggregate: {
            args: Prisma.UserAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateUser>
          }
          groupBy: {
            args: Prisma.UserGroupByArgs<ExtArgs>
            result: $Utils.Optional<UserGroupByOutputType>[]
          }
          count: {
            args: Prisma.UserCountArgs<ExtArgs>
            result: $Utils.Optional<UserCountAggregateOutputType> | number
          }
        }
      }
      Session: {
        payload: Prisma.$SessionPayload<ExtArgs>
        fields: Prisma.SessionFieldRefs
        operations: {
          findUnique: {
            args: Prisma.SessionFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$SessionPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.SessionFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$SessionPayload>
          }
          findFirst: {
            args: Prisma.SessionFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$SessionPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.SessionFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$SessionPayload>
          }
          findMany: {
            args: Prisma.SessionFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$SessionPayload>[]
          }
          create: {
            args: Prisma.SessionCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$SessionPayload>
          }
          createMany: {
            args: Prisma.SessionCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.SessionCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$SessionPayload>[]
          }
          delete: {
            args: Prisma.SessionDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$SessionPayload>
          }
          update: {
            args: Prisma.SessionUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$SessionPayload>
          }
          deleteMany: {
            args: Prisma.SessionDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.SessionUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.SessionUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$SessionPayload>[]
          }
          upsert: {
            args: Prisma.SessionUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$SessionPayload>
          }
          aggregate: {
            args: Prisma.SessionAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateSession>
          }
          groupBy: {
            args: Prisma.SessionGroupByArgs<ExtArgs>
            result: $Utils.Optional<SessionGroupByOutputType>[]
          }
          count: {
            args: Prisma.SessionCountArgs<ExtArgs>
            result: $Utils.Optional<SessionCountAggregateOutputType> | number
          }
        }
      }
      Account: {
        payload: Prisma.$AccountPayload<ExtArgs>
        fields: Prisma.AccountFieldRefs
        operations: {
          findUnique: {
            args: Prisma.AccountFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.AccountFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountPayload>
          }
          findFirst: {
            args: Prisma.AccountFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.AccountFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountPayload>
          }
          findMany: {
            args: Prisma.AccountFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountPayload>[]
          }
          create: {
            args: Prisma.AccountCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountPayload>
          }
          createMany: {
            args: Prisma.AccountCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.AccountCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountPayload>[]
          }
          delete: {
            args: Prisma.AccountDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountPayload>
          }
          update: {
            args: Prisma.AccountUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountPayload>
          }
          deleteMany: {
            args: Prisma.AccountDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.AccountUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.AccountUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountPayload>[]
          }
          upsert: {
            args: Prisma.AccountUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AccountPayload>
          }
          aggregate: {
            args: Prisma.AccountAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateAccount>
          }
          groupBy: {
            args: Prisma.AccountGroupByArgs<ExtArgs>
            result: $Utils.Optional<AccountGroupByOutputType>[]
          }
          count: {
            args: Prisma.AccountCountArgs<ExtArgs>
            result: $Utils.Optional<AccountCountAggregateOutputType> | number
          }
        }
      }
      Verification: {
        payload: Prisma.$VerificationPayload<ExtArgs>
        fields: Prisma.VerificationFieldRefs
        operations: {
          findUnique: {
            args: Prisma.VerificationFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$VerificationPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.VerificationFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$VerificationPayload>
          }
          findFirst: {
            args: Prisma.VerificationFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$VerificationPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.VerificationFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$VerificationPayload>
          }
          findMany: {
            args: Prisma.VerificationFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$VerificationPayload>[]
          }
          create: {
            args: Prisma.VerificationCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$VerificationPayload>
          }
          createMany: {
            args: Prisma.VerificationCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.VerificationCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$VerificationPayload>[]
          }
          delete: {
            args: Prisma.VerificationDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$VerificationPayload>
          }
          update: {
            args: Prisma.VerificationUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$VerificationPayload>
          }
          deleteMany: {
            args: Prisma.VerificationDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.VerificationUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.VerificationUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$VerificationPayload>[]
          }
          upsert: {
            args: Prisma.VerificationUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$VerificationPayload>
          }
          aggregate: {
            args: Prisma.VerificationAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateVerification>
          }
          groupBy: {
            args: Prisma.VerificationGroupByArgs<ExtArgs>
            result: $Utils.Optional<VerificationGroupByOutputType>[]
          }
          count: {
            args: Prisma.VerificationCountArgs<ExtArgs>
            result: $Utils.Optional<VerificationCountAggregateOutputType> | number
          }
        }
      }
      jwks: {
        payload: Prisma.$jwksPayload<ExtArgs>
        fields: Prisma.jwksFieldRefs
        operations: {
          findUnique: {
            args: Prisma.jwksFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$jwksPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.jwksFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$jwksPayload>
          }
          findFirst: {
            args: Prisma.jwksFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$jwksPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.jwksFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$jwksPayload>
          }
          findMany: {
            args: Prisma.jwksFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$jwksPayload>[]
          }
          create: {
            args: Prisma.jwksCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$jwksPayload>
          }
          createMany: {
            args: Prisma.jwksCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.jwksCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$jwksPayload>[]
          }
          delete: {
            args: Prisma.jwksDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$jwksPayload>
          }
          update: {
            args: Prisma.jwksUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$jwksPayload>
          }
          deleteMany: {
            args: Prisma.jwksDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.jwksUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.jwksUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$jwksPayload>[]
          }
          upsert: {
            args: Prisma.jwksUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$jwksPayload>
          }
          aggregate: {
            args: Prisma.JwksAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateJwks>
          }
          groupBy: {
            args: Prisma.jwksGroupByArgs<ExtArgs>
            result: $Utils.Optional<JwksGroupByOutputType>[]
          }
          count: {
            args: Prisma.jwksCountArgs<ExtArgs>
            result: $Utils.Optional<JwksCountAggregateOutputType> | number
          }
        }
      }
      oauthClient: {
        payload: Prisma.$oauthClientPayload<ExtArgs>
        fields: Prisma.oauthClientFieldRefs
        operations: {
          findUnique: {
            args: Prisma.oauthClientFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthClientPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.oauthClientFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthClientPayload>
          }
          findFirst: {
            args: Prisma.oauthClientFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthClientPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.oauthClientFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthClientPayload>
          }
          findMany: {
            args: Prisma.oauthClientFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthClientPayload>[]
          }
          create: {
            args: Prisma.oauthClientCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthClientPayload>
          }
          createMany: {
            args: Prisma.oauthClientCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.oauthClientCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthClientPayload>[]
          }
          delete: {
            args: Prisma.oauthClientDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthClientPayload>
          }
          update: {
            args: Prisma.oauthClientUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthClientPayload>
          }
          deleteMany: {
            args: Prisma.oauthClientDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.oauthClientUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.oauthClientUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthClientPayload>[]
          }
          upsert: {
            args: Prisma.oauthClientUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthClientPayload>
          }
          aggregate: {
            args: Prisma.OauthClientAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateOauthClient>
          }
          groupBy: {
            args: Prisma.oauthClientGroupByArgs<ExtArgs>
            result: $Utils.Optional<OauthClientGroupByOutputType>[]
          }
          count: {
            args: Prisma.oauthClientCountArgs<ExtArgs>
            result: $Utils.Optional<OauthClientCountAggregateOutputType> | number
          }
        }
      }
      oauthResource: {
        payload: Prisma.$oauthResourcePayload<ExtArgs>
        fields: Prisma.oauthResourceFieldRefs
        operations: {
          findUnique: {
            args: Prisma.oauthResourceFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthResourcePayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.oauthResourceFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthResourcePayload>
          }
          findFirst: {
            args: Prisma.oauthResourceFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthResourcePayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.oauthResourceFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthResourcePayload>
          }
          findMany: {
            args: Prisma.oauthResourceFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthResourcePayload>[]
          }
          create: {
            args: Prisma.oauthResourceCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthResourcePayload>
          }
          createMany: {
            args: Prisma.oauthResourceCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.oauthResourceCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthResourcePayload>[]
          }
          delete: {
            args: Prisma.oauthResourceDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthResourcePayload>
          }
          update: {
            args: Prisma.oauthResourceUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthResourcePayload>
          }
          deleteMany: {
            args: Prisma.oauthResourceDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.oauthResourceUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.oauthResourceUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthResourcePayload>[]
          }
          upsert: {
            args: Prisma.oauthResourceUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthResourcePayload>
          }
          aggregate: {
            args: Prisma.OauthResourceAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateOauthResource>
          }
          groupBy: {
            args: Prisma.oauthResourceGroupByArgs<ExtArgs>
            result: $Utils.Optional<OauthResourceGroupByOutputType>[]
          }
          count: {
            args: Prisma.oauthResourceCountArgs<ExtArgs>
            result: $Utils.Optional<OauthResourceCountAggregateOutputType> | number
          }
        }
      }
      oauthClientResource: {
        payload: Prisma.$oauthClientResourcePayload<ExtArgs>
        fields: Prisma.oauthClientResourceFieldRefs
        operations: {
          findUnique: {
            args: Prisma.oauthClientResourceFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthClientResourcePayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.oauthClientResourceFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthClientResourcePayload>
          }
          findFirst: {
            args: Prisma.oauthClientResourceFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthClientResourcePayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.oauthClientResourceFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthClientResourcePayload>
          }
          findMany: {
            args: Prisma.oauthClientResourceFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthClientResourcePayload>[]
          }
          create: {
            args: Prisma.oauthClientResourceCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthClientResourcePayload>
          }
          createMany: {
            args: Prisma.oauthClientResourceCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.oauthClientResourceCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthClientResourcePayload>[]
          }
          delete: {
            args: Prisma.oauthClientResourceDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthClientResourcePayload>
          }
          update: {
            args: Prisma.oauthClientResourceUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthClientResourcePayload>
          }
          deleteMany: {
            args: Prisma.oauthClientResourceDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.oauthClientResourceUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.oauthClientResourceUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthClientResourcePayload>[]
          }
          upsert: {
            args: Prisma.oauthClientResourceUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthClientResourcePayload>
          }
          aggregate: {
            args: Prisma.OauthClientResourceAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateOauthClientResource>
          }
          groupBy: {
            args: Prisma.oauthClientResourceGroupByArgs<ExtArgs>
            result: $Utils.Optional<OauthClientResourceGroupByOutputType>[]
          }
          count: {
            args: Prisma.oauthClientResourceCountArgs<ExtArgs>
            result: $Utils.Optional<OauthClientResourceCountAggregateOutputType> | number
          }
        }
      }
      oauthRefreshToken: {
        payload: Prisma.$oauthRefreshTokenPayload<ExtArgs>
        fields: Prisma.oauthRefreshTokenFieldRefs
        operations: {
          findUnique: {
            args: Prisma.oauthRefreshTokenFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthRefreshTokenPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.oauthRefreshTokenFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthRefreshTokenPayload>
          }
          findFirst: {
            args: Prisma.oauthRefreshTokenFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthRefreshTokenPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.oauthRefreshTokenFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthRefreshTokenPayload>
          }
          findMany: {
            args: Prisma.oauthRefreshTokenFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthRefreshTokenPayload>[]
          }
          create: {
            args: Prisma.oauthRefreshTokenCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthRefreshTokenPayload>
          }
          createMany: {
            args: Prisma.oauthRefreshTokenCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.oauthRefreshTokenCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthRefreshTokenPayload>[]
          }
          delete: {
            args: Prisma.oauthRefreshTokenDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthRefreshTokenPayload>
          }
          update: {
            args: Prisma.oauthRefreshTokenUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthRefreshTokenPayload>
          }
          deleteMany: {
            args: Prisma.oauthRefreshTokenDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.oauthRefreshTokenUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.oauthRefreshTokenUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthRefreshTokenPayload>[]
          }
          upsert: {
            args: Prisma.oauthRefreshTokenUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthRefreshTokenPayload>
          }
          aggregate: {
            args: Prisma.OauthRefreshTokenAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateOauthRefreshToken>
          }
          groupBy: {
            args: Prisma.oauthRefreshTokenGroupByArgs<ExtArgs>
            result: $Utils.Optional<OauthRefreshTokenGroupByOutputType>[]
          }
          count: {
            args: Prisma.oauthRefreshTokenCountArgs<ExtArgs>
            result: $Utils.Optional<OauthRefreshTokenCountAggregateOutputType> | number
          }
        }
      }
      oauthAccessToken: {
        payload: Prisma.$oauthAccessTokenPayload<ExtArgs>
        fields: Prisma.oauthAccessTokenFieldRefs
        operations: {
          findUnique: {
            args: Prisma.oauthAccessTokenFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthAccessTokenPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.oauthAccessTokenFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthAccessTokenPayload>
          }
          findFirst: {
            args: Prisma.oauthAccessTokenFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthAccessTokenPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.oauthAccessTokenFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthAccessTokenPayload>
          }
          findMany: {
            args: Prisma.oauthAccessTokenFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthAccessTokenPayload>[]
          }
          create: {
            args: Prisma.oauthAccessTokenCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthAccessTokenPayload>
          }
          createMany: {
            args: Prisma.oauthAccessTokenCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.oauthAccessTokenCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthAccessTokenPayload>[]
          }
          delete: {
            args: Prisma.oauthAccessTokenDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthAccessTokenPayload>
          }
          update: {
            args: Prisma.oauthAccessTokenUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthAccessTokenPayload>
          }
          deleteMany: {
            args: Prisma.oauthAccessTokenDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.oauthAccessTokenUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.oauthAccessTokenUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthAccessTokenPayload>[]
          }
          upsert: {
            args: Prisma.oauthAccessTokenUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthAccessTokenPayload>
          }
          aggregate: {
            args: Prisma.OauthAccessTokenAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateOauthAccessToken>
          }
          groupBy: {
            args: Prisma.oauthAccessTokenGroupByArgs<ExtArgs>
            result: $Utils.Optional<OauthAccessTokenGroupByOutputType>[]
          }
          count: {
            args: Prisma.oauthAccessTokenCountArgs<ExtArgs>
            result: $Utils.Optional<OauthAccessTokenCountAggregateOutputType> | number
          }
        }
      }
      oauthConsent: {
        payload: Prisma.$oauthConsentPayload<ExtArgs>
        fields: Prisma.oauthConsentFieldRefs
        operations: {
          findUnique: {
            args: Prisma.oauthConsentFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthConsentPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.oauthConsentFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthConsentPayload>
          }
          findFirst: {
            args: Prisma.oauthConsentFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthConsentPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.oauthConsentFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthConsentPayload>
          }
          findMany: {
            args: Prisma.oauthConsentFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthConsentPayload>[]
          }
          create: {
            args: Prisma.oauthConsentCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthConsentPayload>
          }
          createMany: {
            args: Prisma.oauthConsentCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.oauthConsentCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthConsentPayload>[]
          }
          delete: {
            args: Prisma.oauthConsentDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthConsentPayload>
          }
          update: {
            args: Prisma.oauthConsentUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthConsentPayload>
          }
          deleteMany: {
            args: Prisma.oauthConsentDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.oauthConsentUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.oauthConsentUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthConsentPayload>[]
          }
          upsert: {
            args: Prisma.oauthConsentUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthConsentPayload>
          }
          aggregate: {
            args: Prisma.OauthConsentAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateOauthConsent>
          }
          groupBy: {
            args: Prisma.oauthConsentGroupByArgs<ExtArgs>
            result: $Utils.Optional<OauthConsentGroupByOutputType>[]
          }
          count: {
            args: Prisma.oauthConsentCountArgs<ExtArgs>
            result: $Utils.Optional<OauthConsentCountAggregateOutputType> | number
          }
        }
      }
      oauthClientAssertion: {
        payload: Prisma.$oauthClientAssertionPayload<ExtArgs>
        fields: Prisma.oauthClientAssertionFieldRefs
        operations: {
          findUnique: {
            args: Prisma.oauthClientAssertionFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthClientAssertionPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.oauthClientAssertionFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthClientAssertionPayload>
          }
          findFirst: {
            args: Prisma.oauthClientAssertionFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthClientAssertionPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.oauthClientAssertionFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthClientAssertionPayload>
          }
          findMany: {
            args: Prisma.oauthClientAssertionFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthClientAssertionPayload>[]
          }
          create: {
            args: Prisma.oauthClientAssertionCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthClientAssertionPayload>
          }
          createMany: {
            args: Prisma.oauthClientAssertionCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.oauthClientAssertionCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthClientAssertionPayload>[]
          }
          delete: {
            args: Prisma.oauthClientAssertionDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthClientAssertionPayload>
          }
          update: {
            args: Prisma.oauthClientAssertionUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthClientAssertionPayload>
          }
          deleteMany: {
            args: Prisma.oauthClientAssertionDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.oauthClientAssertionUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.oauthClientAssertionUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthClientAssertionPayload>[]
          }
          upsert: {
            args: Prisma.oauthClientAssertionUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$oauthClientAssertionPayload>
          }
          aggregate: {
            args: Prisma.OauthClientAssertionAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateOauthClientAssertion>
          }
          groupBy: {
            args: Prisma.oauthClientAssertionGroupByArgs<ExtArgs>
            result: $Utils.Optional<OauthClientAssertionGroupByOutputType>[]
          }
          count: {
            args: Prisma.oauthClientAssertionCountArgs<ExtArgs>
            result: $Utils.Optional<OauthClientAssertionCountAggregateOutputType> | number
          }
        }
      }
    }
  } & {
    other: {
      payload: any
      operations: {
        $executeRaw: {
          args: [query: TemplateStringsArray | Prisma.Sql, ...values: any[]],
          result: any
        }
        $executeRawUnsafe: {
          args: [query: string, ...values: any[]],
          result: any
        }
        $queryRaw: {
          args: [query: TemplateStringsArray | Prisma.Sql, ...values: any[]],
          result: any
        }
        $queryRawUnsafe: {
          args: [query: string, ...values: any[]],
          result: any
        }
      }
    }
  }
  export const defineExtension: $Extensions.ExtendsHook<"define", Prisma.TypeMapCb, $Extensions.DefaultArgs>
  export type DefaultPrismaClient = PrismaClient
  export type ErrorFormat = 'pretty' | 'colorless' | 'minimal'
  export interface PrismaClientOptions {
    /**
     * Overwrites the datasource url from your schema.prisma file
     */
    datasources?: Datasources
    /**
     * Overwrites the datasource url from your schema.prisma file
     */
    datasourceUrl?: string
    /**
     * @default "colorless"
     */
    errorFormat?: ErrorFormat
    /**
     * @example
     * ```
     * // Shorthand for `emit: 'stdout'`
     * log: ['query', 'info', 'warn', 'error']
     * 
     * // Emit as events only
     * log: [
     *   { emit: 'event', level: 'query' },
     *   { emit: 'event', level: 'info' },
     *   { emit: 'event', level: 'warn' }
     *   { emit: 'event', level: 'error' }
     * ]
     * 
     * / Emit as events and log to stdout
     * og: [
     *  { emit: 'stdout', level: 'query' },
     *  { emit: 'stdout', level: 'info' },
     *  { emit: 'stdout', level: 'warn' }
     *  { emit: 'stdout', level: 'error' }
     * 
     * ```
     * Read more in our [docs](https://www.prisma.io/docs/reference/tools-and-interfaces/prisma-client/logging#the-log-option).
     */
    log?: (LogLevel | LogDefinition)[]
    /**
     * The default values for transactionOptions
     * maxWait ?= 2000
     * timeout ?= 5000
     */
    transactionOptions?: {
      maxWait?: number
      timeout?: number
      isolationLevel?: Prisma.TransactionIsolationLevel
    }
    /**
     * Instance of a Driver Adapter, e.g., like one provided by `@prisma/adapter-planetscale`
     */
    adapter?: runtime.SqlDriverAdapterFactory | null
    /**
     * Global configuration for omitting model fields by default.
     * 
     * @example
     * ```
     * const prisma = new PrismaClient({
     *   omit: {
     *     user: {
     *       password: true
     *     }
     *   }
     * })
     * ```
     */
    omit?: Prisma.GlobalOmitConfig
  }
  export type GlobalOmitConfig = {
    user?: UserOmit
    session?: SessionOmit
    account?: AccountOmit
    verification?: VerificationOmit
    jwks?: jwksOmit
    oauthClient?: oauthClientOmit
    oauthResource?: oauthResourceOmit
    oauthClientResource?: oauthClientResourceOmit
    oauthRefreshToken?: oauthRefreshTokenOmit
    oauthAccessToken?: oauthAccessTokenOmit
    oauthConsent?: oauthConsentOmit
    oauthClientAssertion?: oauthClientAssertionOmit
  }

  /* Types for Logging */
  export type LogLevel = 'info' | 'query' | 'warn' | 'error'
  export type LogDefinition = {
    level: LogLevel
    emit: 'stdout' | 'event'
  }

  export type CheckIsLogLevel<T> = T extends LogLevel ? T : never;

  export type GetLogType<T> = CheckIsLogLevel<
    T extends LogDefinition ? T['level'] : T
  >;

  export type GetEvents<T extends any[]> = T extends Array<LogLevel | LogDefinition>
    ? GetLogType<T[number]>
    : never;

  export type QueryEvent = {
    timestamp: Date
    query: string
    params: string
    duration: number
    target: string
  }

  export type LogEvent = {
    timestamp: Date
    message: string
    target: string
  }
  /* End Types for Logging */


  export type PrismaAction =
    | 'findUnique'
    | 'findUniqueOrThrow'
    | 'findMany'
    | 'findFirst'
    | 'findFirstOrThrow'
    | 'create'
    | 'createMany'
    | 'createManyAndReturn'
    | 'update'
    | 'updateMany'
    | 'updateManyAndReturn'
    | 'upsert'
    | 'delete'
    | 'deleteMany'
    | 'executeRaw'
    | 'queryRaw'
    | 'aggregate'
    | 'count'
    | 'runCommandRaw'
    | 'findRaw'
    | 'groupBy'

  // tested in getLogLevel.test.ts
  export function getLogLevel(log: Array<LogLevel | LogDefinition>): LogLevel | undefined;

  /**
   * `PrismaClient` proxy available in interactive transactions.
   */
  export type TransactionClient = Omit<Prisma.DefaultPrismaClient, runtime.ITXClientDenyList>

  export type Datasource = {
    url?: string
  }

  /**
   * Count Types
   */


  /**
   * Count Type UserCountOutputType
   */

  export type UserCountOutputType = {
    sessions: number
    accounts: number
  }

  export type UserCountOutputTypeSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    sessions?: boolean | UserCountOutputTypeCountSessionsArgs
    accounts?: boolean | UserCountOutputTypeCountAccountsArgs
  }

  // Custom InputTypes
  /**
   * UserCountOutputType without action
   */
  export type UserCountOutputTypeDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the UserCountOutputType
     */
    select?: UserCountOutputTypeSelect<ExtArgs> | null
  }

  /**
   * UserCountOutputType without action
   */
  export type UserCountOutputTypeCountSessionsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: SessionWhereInput
  }

  /**
   * UserCountOutputType without action
   */
  export type UserCountOutputTypeCountAccountsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: AccountWhereInput
  }


  /**
   * Models
   */

  /**
   * Model User
   */

  export type AggregateUser = {
    _count: UserCountAggregateOutputType | null
    _min: UserMinAggregateOutputType | null
    _max: UserMaxAggregateOutputType | null
  }

  export type UserMinAggregateOutputType = {
    id: string | null
    name: string | null
    email: string | null
    emailVerified: boolean | null
    image: string | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type UserMaxAggregateOutputType = {
    id: string | null
    name: string | null
    email: string | null
    emailVerified: boolean | null
    image: string | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type UserCountAggregateOutputType = {
    id: number
    name: number
    email: number
    emailVerified: number
    image: number
    createdAt: number
    updatedAt: number
    _all: number
  }


  export type UserMinAggregateInputType = {
    id?: true
    name?: true
    email?: true
    emailVerified?: true
    image?: true
    createdAt?: true
    updatedAt?: true
  }

  export type UserMaxAggregateInputType = {
    id?: true
    name?: true
    email?: true
    emailVerified?: true
    image?: true
    createdAt?: true
    updatedAt?: true
  }

  export type UserCountAggregateInputType = {
    id?: true
    name?: true
    email?: true
    emailVerified?: true
    image?: true
    createdAt?: true
    updatedAt?: true
    _all?: true
  }

  export type UserAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which User to aggregate.
     */
    where?: UserWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Users to fetch.
     */
    orderBy?: UserOrderByWithRelationInput | UserOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: UserWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Users from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Users.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned Users
    **/
    _count?: true | UserCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: UserMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: UserMaxAggregateInputType
  }

  export type GetUserAggregateType<T extends UserAggregateArgs> = {
        [P in keyof T & keyof AggregateUser]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateUser[P]>
      : GetScalarType<T[P], AggregateUser[P]>
  }




  export type UserGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: UserWhereInput
    orderBy?: UserOrderByWithAggregationInput | UserOrderByWithAggregationInput[]
    by: UserScalarFieldEnum[] | UserScalarFieldEnum
    having?: UserScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: UserCountAggregateInputType | true
    _min?: UserMinAggregateInputType
    _max?: UserMaxAggregateInputType
  }

  export type UserGroupByOutputType = {
    id: string
    name: string
    email: string
    emailVerified: boolean
    image: string | null
    createdAt: Date
    updatedAt: Date
    _count: UserCountAggregateOutputType | null
    _min: UserMinAggregateOutputType | null
    _max: UserMaxAggregateOutputType | null
  }

  type GetUserGroupByPayload<T extends UserGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<UserGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof UserGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], UserGroupByOutputType[P]>
            : GetScalarType<T[P], UserGroupByOutputType[P]>
        }
      >
    >


  export type UserSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    name?: boolean
    email?: boolean
    emailVerified?: boolean
    image?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    sessions?: boolean | User$sessionsArgs<ExtArgs>
    accounts?: boolean | User$accountsArgs<ExtArgs>
    _count?: boolean | UserCountOutputTypeDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["user"]>

  export type UserSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    name?: boolean
    email?: boolean
    emailVerified?: boolean
    image?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }, ExtArgs["result"]["user"]>

  export type UserSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    name?: boolean
    email?: boolean
    emailVerified?: boolean
    image?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }, ExtArgs["result"]["user"]>

  export type UserSelectScalar = {
    id?: boolean
    name?: boolean
    email?: boolean
    emailVerified?: boolean
    image?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }

  export type UserOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "name" | "email" | "emailVerified" | "image" | "createdAt" | "updatedAt", ExtArgs["result"]["user"]>
  export type UserInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    sessions?: boolean | User$sessionsArgs<ExtArgs>
    accounts?: boolean | User$accountsArgs<ExtArgs>
    _count?: boolean | UserCountOutputTypeDefaultArgs<ExtArgs>
  }
  export type UserIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {}
  export type UserIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {}

  export type $UserPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "User"
    objects: {
      sessions: Prisma.$SessionPayload<ExtArgs>[]
      accounts: Prisma.$AccountPayload<ExtArgs>[]
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      name: string
      email: string
      emailVerified: boolean
      image: string | null
      createdAt: Date
      updatedAt: Date
    }, ExtArgs["result"]["user"]>
    composites: {}
  }

  type UserGetPayload<S extends boolean | null | undefined | UserDefaultArgs> = $Result.GetResult<Prisma.$UserPayload, S>

  type UserCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<UserFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: UserCountAggregateInputType | true
    }

  export interface UserDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['User'], meta: { name: 'User' } }
    /**
     * Find zero or one User that matches the filter.
     * @param {UserFindUniqueArgs} args - Arguments to find a User
     * @example
     * // Get one User
     * const user = await prisma.user.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends UserFindUniqueArgs>(args: SelectSubset<T, UserFindUniqueArgs<ExtArgs>>): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one User that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {UserFindUniqueOrThrowArgs} args - Arguments to find a User
     * @example
     * // Get one User
     * const user = await prisma.user.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends UserFindUniqueOrThrowArgs>(args: SelectSubset<T, UserFindUniqueOrThrowArgs<ExtArgs>>): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first User that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UserFindFirstArgs} args - Arguments to find a User
     * @example
     * // Get one User
     * const user = await prisma.user.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends UserFindFirstArgs>(args?: SelectSubset<T, UserFindFirstArgs<ExtArgs>>): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first User that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UserFindFirstOrThrowArgs} args - Arguments to find a User
     * @example
     * // Get one User
     * const user = await prisma.user.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends UserFindFirstOrThrowArgs>(args?: SelectSubset<T, UserFindFirstOrThrowArgs<ExtArgs>>): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more Users that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UserFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all Users
     * const users = await prisma.user.findMany()
     * 
     * // Get first 10 Users
     * const users = await prisma.user.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const userWithIdOnly = await prisma.user.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends UserFindManyArgs>(args?: SelectSubset<T, UserFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a User.
     * @param {UserCreateArgs} args - Arguments to create a User.
     * @example
     * // Create one User
     * const User = await prisma.user.create({
     *   data: {
     *     // ... data to create a User
     *   }
     * })
     * 
     */
    create<T extends UserCreateArgs>(args: SelectSubset<T, UserCreateArgs<ExtArgs>>): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many Users.
     * @param {UserCreateManyArgs} args - Arguments to create many Users.
     * @example
     * // Create many Users
     * const user = await prisma.user.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends UserCreateManyArgs>(args?: SelectSubset<T, UserCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many Users and returns the data saved in the database.
     * @param {UserCreateManyAndReturnArgs} args - Arguments to create many Users.
     * @example
     * // Create many Users
     * const user = await prisma.user.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many Users and only return the `id`
     * const userWithIdOnly = await prisma.user.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends UserCreateManyAndReturnArgs>(args?: SelectSubset<T, UserCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a User.
     * @param {UserDeleteArgs} args - Arguments to delete one User.
     * @example
     * // Delete one User
     * const User = await prisma.user.delete({
     *   where: {
     *     // ... filter to delete one User
     *   }
     * })
     * 
     */
    delete<T extends UserDeleteArgs>(args: SelectSubset<T, UserDeleteArgs<ExtArgs>>): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one User.
     * @param {UserUpdateArgs} args - Arguments to update one User.
     * @example
     * // Update one User
     * const user = await prisma.user.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends UserUpdateArgs>(args: SelectSubset<T, UserUpdateArgs<ExtArgs>>): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more Users.
     * @param {UserDeleteManyArgs} args - Arguments to filter Users to delete.
     * @example
     * // Delete a few Users
     * const { count } = await prisma.user.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends UserDeleteManyArgs>(args?: SelectSubset<T, UserDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Users.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UserUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many Users
     * const user = await prisma.user.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends UserUpdateManyArgs>(args: SelectSubset<T, UserUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Users and returns the data updated in the database.
     * @param {UserUpdateManyAndReturnArgs} args - Arguments to update many Users.
     * @example
     * // Update many Users
     * const user = await prisma.user.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more Users and only return the `id`
     * const userWithIdOnly = await prisma.user.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends UserUpdateManyAndReturnArgs>(args: SelectSubset<T, UserUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one User.
     * @param {UserUpsertArgs} args - Arguments to update or create a User.
     * @example
     * // Update or create a User
     * const user = await prisma.user.upsert({
     *   create: {
     *     // ... data to create a User
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the User we want to update
     *   }
     * })
     */
    upsert<T extends UserUpsertArgs>(args: SelectSubset<T, UserUpsertArgs<ExtArgs>>): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of Users.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UserCountArgs} args - Arguments to filter Users to count.
     * @example
     * // Count the number of Users
     * const count = await prisma.user.count({
     *   where: {
     *     // ... the filter for the Users we want to count
     *   }
     * })
    **/
    count<T extends UserCountArgs>(
      args?: Subset<T, UserCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], UserCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a User.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UserAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends UserAggregateArgs>(args: Subset<T, UserAggregateArgs>): Prisma.PrismaPromise<GetUserAggregateType<T>>

    /**
     * Group by User.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UserGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends UserGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: UserGroupByArgs['orderBy'] }
        : { orderBy?: UserGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, UserGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetUserGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the User model
   */
  readonly fields: UserFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for User.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__UserClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    sessions<T extends User$sessionsArgs<ExtArgs> = {}>(args?: Subset<T, User$sessionsArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$SessionPayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
    accounts<T extends User$accountsArgs<ExtArgs> = {}>(args?: Subset<T, User$accountsArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$AccountPayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the User model
   */
  interface UserFieldRefs {
    readonly id: FieldRef<"User", 'String'>
    readonly name: FieldRef<"User", 'String'>
    readonly email: FieldRef<"User", 'String'>
    readonly emailVerified: FieldRef<"User", 'Boolean'>
    readonly image: FieldRef<"User", 'String'>
    readonly createdAt: FieldRef<"User", 'DateTime'>
    readonly updatedAt: FieldRef<"User", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * User findUnique
   */
  export type UserFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Omit specific fields from the User
     */
    omit?: UserOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: UserInclude<ExtArgs> | null
    /**
     * Filter, which User to fetch.
     */
    where: UserWhereUniqueInput
  }

  /**
   * User findUniqueOrThrow
   */
  export type UserFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Omit specific fields from the User
     */
    omit?: UserOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: UserInclude<ExtArgs> | null
    /**
     * Filter, which User to fetch.
     */
    where: UserWhereUniqueInput
  }

  /**
   * User findFirst
   */
  export type UserFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Omit specific fields from the User
     */
    omit?: UserOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: UserInclude<ExtArgs> | null
    /**
     * Filter, which User to fetch.
     */
    where?: UserWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Users to fetch.
     */
    orderBy?: UserOrderByWithRelationInput | UserOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Users.
     */
    cursor?: UserWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Users from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Users.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Users.
     */
    distinct?: UserScalarFieldEnum | UserScalarFieldEnum[]
  }

  /**
   * User findFirstOrThrow
   */
  export type UserFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Omit specific fields from the User
     */
    omit?: UserOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: UserInclude<ExtArgs> | null
    /**
     * Filter, which User to fetch.
     */
    where?: UserWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Users to fetch.
     */
    orderBy?: UserOrderByWithRelationInput | UserOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Users.
     */
    cursor?: UserWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Users from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Users.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Users.
     */
    distinct?: UserScalarFieldEnum | UserScalarFieldEnum[]
  }

  /**
   * User findMany
   */
  export type UserFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Omit specific fields from the User
     */
    omit?: UserOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: UserInclude<ExtArgs> | null
    /**
     * Filter, which Users to fetch.
     */
    where?: UserWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Users to fetch.
     */
    orderBy?: UserOrderByWithRelationInput | UserOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing Users.
     */
    cursor?: UserWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Users from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Users.
     */
    skip?: number
    distinct?: UserScalarFieldEnum | UserScalarFieldEnum[]
  }

  /**
   * User create
   */
  export type UserCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Omit specific fields from the User
     */
    omit?: UserOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: UserInclude<ExtArgs> | null
    /**
     * The data needed to create a User.
     */
    data: XOR<UserCreateInput, UserUncheckedCreateInput>
  }

  /**
   * User createMany
   */
  export type UserCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many Users.
     */
    data: UserCreateManyInput | UserCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * User createManyAndReturn
   */
  export type UserCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the User
     */
    omit?: UserOmit<ExtArgs> | null
    /**
     * The data used to create many Users.
     */
    data: UserCreateManyInput | UserCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * User update
   */
  export type UserUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Omit specific fields from the User
     */
    omit?: UserOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: UserInclude<ExtArgs> | null
    /**
     * The data needed to update a User.
     */
    data: XOR<UserUpdateInput, UserUncheckedUpdateInput>
    /**
     * Choose, which User to update.
     */
    where: UserWhereUniqueInput
  }

  /**
   * User updateMany
   */
  export type UserUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update Users.
     */
    data: XOR<UserUpdateManyMutationInput, UserUncheckedUpdateManyInput>
    /**
     * Filter which Users to update
     */
    where?: UserWhereInput
    /**
     * Limit how many Users to update.
     */
    limit?: number
  }

  /**
   * User updateManyAndReturn
   */
  export type UserUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the User
     */
    omit?: UserOmit<ExtArgs> | null
    /**
     * The data used to update Users.
     */
    data: XOR<UserUpdateManyMutationInput, UserUncheckedUpdateManyInput>
    /**
     * Filter which Users to update
     */
    where?: UserWhereInput
    /**
     * Limit how many Users to update.
     */
    limit?: number
  }

  /**
   * User upsert
   */
  export type UserUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Omit specific fields from the User
     */
    omit?: UserOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: UserInclude<ExtArgs> | null
    /**
     * The filter to search for the User to update in case it exists.
     */
    where: UserWhereUniqueInput
    /**
     * In case the User found by the `where` argument doesn't exist, create a new User with this data.
     */
    create: XOR<UserCreateInput, UserUncheckedCreateInput>
    /**
     * In case the User was found with the provided `where` argument, update it with this data.
     */
    update: XOR<UserUpdateInput, UserUncheckedUpdateInput>
  }

  /**
   * User delete
   */
  export type UserDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Omit specific fields from the User
     */
    omit?: UserOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: UserInclude<ExtArgs> | null
    /**
     * Filter which User to delete.
     */
    where: UserWhereUniqueInput
  }

  /**
   * User deleteMany
   */
  export type UserDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Users to delete
     */
    where?: UserWhereInput
    /**
     * Limit how many Users to delete.
     */
    limit?: number
  }

  /**
   * User.sessions
   */
  export type User$sessionsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Session
     */
    select?: SessionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Session
     */
    omit?: SessionOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: SessionInclude<ExtArgs> | null
    where?: SessionWhereInput
    orderBy?: SessionOrderByWithRelationInput | SessionOrderByWithRelationInput[]
    cursor?: SessionWhereUniqueInput
    take?: number
    skip?: number
    distinct?: SessionScalarFieldEnum | SessionScalarFieldEnum[]
  }

  /**
   * User.accounts
   */
  export type User$accountsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Account
     */
    select?: AccountSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Account
     */
    omit?: AccountOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: AccountInclude<ExtArgs> | null
    where?: AccountWhereInput
    orderBy?: AccountOrderByWithRelationInput | AccountOrderByWithRelationInput[]
    cursor?: AccountWhereUniqueInput
    take?: number
    skip?: number
    distinct?: AccountScalarFieldEnum | AccountScalarFieldEnum[]
  }

  /**
   * User without action
   */
  export type UserDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Omit specific fields from the User
     */
    omit?: UserOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: UserInclude<ExtArgs> | null
  }


  /**
   * Model Session
   */

  export type AggregateSession = {
    _count: SessionCountAggregateOutputType | null
    _min: SessionMinAggregateOutputType | null
    _max: SessionMaxAggregateOutputType | null
  }

  export type SessionMinAggregateOutputType = {
    id: string | null
    expiresAt: Date | null
    token: string | null
    createdAt: Date | null
    updatedAt: Date | null
    ipAddress: string | null
    userAgent: string | null
    userId: string | null
  }

  export type SessionMaxAggregateOutputType = {
    id: string | null
    expiresAt: Date | null
    token: string | null
    createdAt: Date | null
    updatedAt: Date | null
    ipAddress: string | null
    userAgent: string | null
    userId: string | null
  }

  export type SessionCountAggregateOutputType = {
    id: number
    expiresAt: number
    token: number
    createdAt: number
    updatedAt: number
    ipAddress: number
    userAgent: number
    userId: number
    _all: number
  }


  export type SessionMinAggregateInputType = {
    id?: true
    expiresAt?: true
    token?: true
    createdAt?: true
    updatedAt?: true
    ipAddress?: true
    userAgent?: true
    userId?: true
  }

  export type SessionMaxAggregateInputType = {
    id?: true
    expiresAt?: true
    token?: true
    createdAt?: true
    updatedAt?: true
    ipAddress?: true
    userAgent?: true
    userId?: true
  }

  export type SessionCountAggregateInputType = {
    id?: true
    expiresAt?: true
    token?: true
    createdAt?: true
    updatedAt?: true
    ipAddress?: true
    userAgent?: true
    userId?: true
    _all?: true
  }

  export type SessionAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Session to aggregate.
     */
    where?: SessionWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Sessions to fetch.
     */
    orderBy?: SessionOrderByWithRelationInput | SessionOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: SessionWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Sessions from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Sessions.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned Sessions
    **/
    _count?: true | SessionCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: SessionMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: SessionMaxAggregateInputType
  }

  export type GetSessionAggregateType<T extends SessionAggregateArgs> = {
        [P in keyof T & keyof AggregateSession]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateSession[P]>
      : GetScalarType<T[P], AggregateSession[P]>
  }




  export type SessionGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: SessionWhereInput
    orderBy?: SessionOrderByWithAggregationInput | SessionOrderByWithAggregationInput[]
    by: SessionScalarFieldEnum[] | SessionScalarFieldEnum
    having?: SessionScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: SessionCountAggregateInputType | true
    _min?: SessionMinAggregateInputType
    _max?: SessionMaxAggregateInputType
  }

  export type SessionGroupByOutputType = {
    id: string
    expiresAt: Date
    token: string
    createdAt: Date
    updatedAt: Date
    ipAddress: string | null
    userAgent: string | null
    userId: string
    _count: SessionCountAggregateOutputType | null
    _min: SessionMinAggregateOutputType | null
    _max: SessionMaxAggregateOutputType | null
  }

  type GetSessionGroupByPayload<T extends SessionGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<SessionGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof SessionGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], SessionGroupByOutputType[P]>
            : GetScalarType<T[P], SessionGroupByOutputType[P]>
        }
      >
    >


  export type SessionSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    expiresAt?: boolean
    token?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    ipAddress?: boolean
    userAgent?: boolean
    userId?: boolean
    user?: boolean | UserDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["session"]>

  export type SessionSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    expiresAt?: boolean
    token?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    ipAddress?: boolean
    userAgent?: boolean
    userId?: boolean
    user?: boolean | UserDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["session"]>

  export type SessionSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    expiresAt?: boolean
    token?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    ipAddress?: boolean
    userAgent?: boolean
    userId?: boolean
    user?: boolean | UserDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["session"]>

  export type SessionSelectScalar = {
    id?: boolean
    expiresAt?: boolean
    token?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    ipAddress?: boolean
    userAgent?: boolean
    userId?: boolean
  }

  export type SessionOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "expiresAt" | "token" | "createdAt" | "updatedAt" | "ipAddress" | "userAgent" | "userId", ExtArgs["result"]["session"]>
  export type SessionInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    user?: boolean | UserDefaultArgs<ExtArgs>
  }
  export type SessionIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    user?: boolean | UserDefaultArgs<ExtArgs>
  }
  export type SessionIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    user?: boolean | UserDefaultArgs<ExtArgs>
  }

  export type $SessionPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "Session"
    objects: {
      user: Prisma.$UserPayload<ExtArgs>
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      expiresAt: Date
      token: string
      createdAt: Date
      updatedAt: Date
      ipAddress: string | null
      userAgent: string | null
      userId: string
    }, ExtArgs["result"]["session"]>
    composites: {}
  }

  type SessionGetPayload<S extends boolean | null | undefined | SessionDefaultArgs> = $Result.GetResult<Prisma.$SessionPayload, S>

  type SessionCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<SessionFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: SessionCountAggregateInputType | true
    }

  export interface SessionDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['Session'], meta: { name: 'Session' } }
    /**
     * Find zero or one Session that matches the filter.
     * @param {SessionFindUniqueArgs} args - Arguments to find a Session
     * @example
     * // Get one Session
     * const session = await prisma.session.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends SessionFindUniqueArgs>(args: SelectSubset<T, SessionFindUniqueArgs<ExtArgs>>): Prisma__SessionClient<$Result.GetResult<Prisma.$SessionPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one Session that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {SessionFindUniqueOrThrowArgs} args - Arguments to find a Session
     * @example
     * // Get one Session
     * const session = await prisma.session.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends SessionFindUniqueOrThrowArgs>(args: SelectSubset<T, SessionFindUniqueOrThrowArgs<ExtArgs>>): Prisma__SessionClient<$Result.GetResult<Prisma.$SessionPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Session that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {SessionFindFirstArgs} args - Arguments to find a Session
     * @example
     * // Get one Session
     * const session = await prisma.session.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends SessionFindFirstArgs>(args?: SelectSubset<T, SessionFindFirstArgs<ExtArgs>>): Prisma__SessionClient<$Result.GetResult<Prisma.$SessionPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Session that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {SessionFindFirstOrThrowArgs} args - Arguments to find a Session
     * @example
     * // Get one Session
     * const session = await prisma.session.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends SessionFindFirstOrThrowArgs>(args?: SelectSubset<T, SessionFindFirstOrThrowArgs<ExtArgs>>): Prisma__SessionClient<$Result.GetResult<Prisma.$SessionPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more Sessions that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {SessionFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all Sessions
     * const sessions = await prisma.session.findMany()
     * 
     * // Get first 10 Sessions
     * const sessions = await prisma.session.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const sessionWithIdOnly = await prisma.session.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends SessionFindManyArgs>(args?: SelectSubset<T, SessionFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$SessionPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a Session.
     * @param {SessionCreateArgs} args - Arguments to create a Session.
     * @example
     * // Create one Session
     * const Session = await prisma.session.create({
     *   data: {
     *     // ... data to create a Session
     *   }
     * })
     * 
     */
    create<T extends SessionCreateArgs>(args: SelectSubset<T, SessionCreateArgs<ExtArgs>>): Prisma__SessionClient<$Result.GetResult<Prisma.$SessionPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many Sessions.
     * @param {SessionCreateManyArgs} args - Arguments to create many Sessions.
     * @example
     * // Create many Sessions
     * const session = await prisma.session.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends SessionCreateManyArgs>(args?: SelectSubset<T, SessionCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many Sessions and returns the data saved in the database.
     * @param {SessionCreateManyAndReturnArgs} args - Arguments to create many Sessions.
     * @example
     * // Create many Sessions
     * const session = await prisma.session.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many Sessions and only return the `id`
     * const sessionWithIdOnly = await prisma.session.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends SessionCreateManyAndReturnArgs>(args?: SelectSubset<T, SessionCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$SessionPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a Session.
     * @param {SessionDeleteArgs} args - Arguments to delete one Session.
     * @example
     * // Delete one Session
     * const Session = await prisma.session.delete({
     *   where: {
     *     // ... filter to delete one Session
     *   }
     * })
     * 
     */
    delete<T extends SessionDeleteArgs>(args: SelectSubset<T, SessionDeleteArgs<ExtArgs>>): Prisma__SessionClient<$Result.GetResult<Prisma.$SessionPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one Session.
     * @param {SessionUpdateArgs} args - Arguments to update one Session.
     * @example
     * // Update one Session
     * const session = await prisma.session.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends SessionUpdateArgs>(args: SelectSubset<T, SessionUpdateArgs<ExtArgs>>): Prisma__SessionClient<$Result.GetResult<Prisma.$SessionPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more Sessions.
     * @param {SessionDeleteManyArgs} args - Arguments to filter Sessions to delete.
     * @example
     * // Delete a few Sessions
     * const { count } = await prisma.session.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends SessionDeleteManyArgs>(args?: SelectSubset<T, SessionDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Sessions.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {SessionUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many Sessions
     * const session = await prisma.session.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends SessionUpdateManyArgs>(args: SelectSubset<T, SessionUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Sessions and returns the data updated in the database.
     * @param {SessionUpdateManyAndReturnArgs} args - Arguments to update many Sessions.
     * @example
     * // Update many Sessions
     * const session = await prisma.session.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more Sessions and only return the `id`
     * const sessionWithIdOnly = await prisma.session.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends SessionUpdateManyAndReturnArgs>(args: SelectSubset<T, SessionUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$SessionPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one Session.
     * @param {SessionUpsertArgs} args - Arguments to update or create a Session.
     * @example
     * // Update or create a Session
     * const session = await prisma.session.upsert({
     *   create: {
     *     // ... data to create a Session
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the Session we want to update
     *   }
     * })
     */
    upsert<T extends SessionUpsertArgs>(args: SelectSubset<T, SessionUpsertArgs<ExtArgs>>): Prisma__SessionClient<$Result.GetResult<Prisma.$SessionPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of Sessions.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {SessionCountArgs} args - Arguments to filter Sessions to count.
     * @example
     * // Count the number of Sessions
     * const count = await prisma.session.count({
     *   where: {
     *     // ... the filter for the Sessions we want to count
     *   }
     * })
    **/
    count<T extends SessionCountArgs>(
      args?: Subset<T, SessionCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], SessionCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a Session.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {SessionAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends SessionAggregateArgs>(args: Subset<T, SessionAggregateArgs>): Prisma.PrismaPromise<GetSessionAggregateType<T>>

    /**
     * Group by Session.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {SessionGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends SessionGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: SessionGroupByArgs['orderBy'] }
        : { orderBy?: SessionGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, SessionGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetSessionGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the Session model
   */
  readonly fields: SessionFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for Session.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__SessionClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    user<T extends UserDefaultArgs<ExtArgs> = {}>(args?: Subset<T, UserDefaultArgs<ExtArgs>>): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the Session model
   */
  interface SessionFieldRefs {
    readonly id: FieldRef<"Session", 'String'>
    readonly expiresAt: FieldRef<"Session", 'DateTime'>
    readonly token: FieldRef<"Session", 'String'>
    readonly createdAt: FieldRef<"Session", 'DateTime'>
    readonly updatedAt: FieldRef<"Session", 'DateTime'>
    readonly ipAddress: FieldRef<"Session", 'String'>
    readonly userAgent: FieldRef<"Session", 'String'>
    readonly userId: FieldRef<"Session", 'String'>
  }
    

  // Custom InputTypes
  /**
   * Session findUnique
   */
  export type SessionFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Session
     */
    select?: SessionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Session
     */
    omit?: SessionOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: SessionInclude<ExtArgs> | null
    /**
     * Filter, which Session to fetch.
     */
    where: SessionWhereUniqueInput
  }

  /**
   * Session findUniqueOrThrow
   */
  export type SessionFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Session
     */
    select?: SessionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Session
     */
    omit?: SessionOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: SessionInclude<ExtArgs> | null
    /**
     * Filter, which Session to fetch.
     */
    where: SessionWhereUniqueInput
  }

  /**
   * Session findFirst
   */
  export type SessionFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Session
     */
    select?: SessionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Session
     */
    omit?: SessionOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: SessionInclude<ExtArgs> | null
    /**
     * Filter, which Session to fetch.
     */
    where?: SessionWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Sessions to fetch.
     */
    orderBy?: SessionOrderByWithRelationInput | SessionOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Sessions.
     */
    cursor?: SessionWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Sessions from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Sessions.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Sessions.
     */
    distinct?: SessionScalarFieldEnum | SessionScalarFieldEnum[]
  }

  /**
   * Session findFirstOrThrow
   */
  export type SessionFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Session
     */
    select?: SessionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Session
     */
    omit?: SessionOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: SessionInclude<ExtArgs> | null
    /**
     * Filter, which Session to fetch.
     */
    where?: SessionWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Sessions to fetch.
     */
    orderBy?: SessionOrderByWithRelationInput | SessionOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Sessions.
     */
    cursor?: SessionWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Sessions from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Sessions.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Sessions.
     */
    distinct?: SessionScalarFieldEnum | SessionScalarFieldEnum[]
  }

  /**
   * Session findMany
   */
  export type SessionFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Session
     */
    select?: SessionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Session
     */
    omit?: SessionOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: SessionInclude<ExtArgs> | null
    /**
     * Filter, which Sessions to fetch.
     */
    where?: SessionWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Sessions to fetch.
     */
    orderBy?: SessionOrderByWithRelationInput | SessionOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing Sessions.
     */
    cursor?: SessionWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Sessions from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Sessions.
     */
    skip?: number
    distinct?: SessionScalarFieldEnum | SessionScalarFieldEnum[]
  }

  /**
   * Session create
   */
  export type SessionCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Session
     */
    select?: SessionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Session
     */
    omit?: SessionOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: SessionInclude<ExtArgs> | null
    /**
     * The data needed to create a Session.
     */
    data: XOR<SessionCreateInput, SessionUncheckedCreateInput>
  }

  /**
   * Session createMany
   */
  export type SessionCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many Sessions.
     */
    data: SessionCreateManyInput | SessionCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * Session createManyAndReturn
   */
  export type SessionCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Session
     */
    select?: SessionSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Session
     */
    omit?: SessionOmit<ExtArgs> | null
    /**
     * The data used to create many Sessions.
     */
    data: SessionCreateManyInput | SessionCreateManyInput[]
    skipDuplicates?: boolean
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: SessionIncludeCreateManyAndReturn<ExtArgs> | null
  }

  /**
   * Session update
   */
  export type SessionUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Session
     */
    select?: SessionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Session
     */
    omit?: SessionOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: SessionInclude<ExtArgs> | null
    /**
     * The data needed to update a Session.
     */
    data: XOR<SessionUpdateInput, SessionUncheckedUpdateInput>
    /**
     * Choose, which Session to update.
     */
    where: SessionWhereUniqueInput
  }

  /**
   * Session updateMany
   */
  export type SessionUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update Sessions.
     */
    data: XOR<SessionUpdateManyMutationInput, SessionUncheckedUpdateManyInput>
    /**
     * Filter which Sessions to update
     */
    where?: SessionWhereInput
    /**
     * Limit how many Sessions to update.
     */
    limit?: number
  }

  /**
   * Session updateManyAndReturn
   */
  export type SessionUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Session
     */
    select?: SessionSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Session
     */
    omit?: SessionOmit<ExtArgs> | null
    /**
     * The data used to update Sessions.
     */
    data: XOR<SessionUpdateManyMutationInput, SessionUncheckedUpdateManyInput>
    /**
     * Filter which Sessions to update
     */
    where?: SessionWhereInput
    /**
     * Limit how many Sessions to update.
     */
    limit?: number
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: SessionIncludeUpdateManyAndReturn<ExtArgs> | null
  }

  /**
   * Session upsert
   */
  export type SessionUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Session
     */
    select?: SessionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Session
     */
    omit?: SessionOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: SessionInclude<ExtArgs> | null
    /**
     * The filter to search for the Session to update in case it exists.
     */
    where: SessionWhereUniqueInput
    /**
     * In case the Session found by the `where` argument doesn't exist, create a new Session with this data.
     */
    create: XOR<SessionCreateInput, SessionUncheckedCreateInput>
    /**
     * In case the Session was found with the provided `where` argument, update it with this data.
     */
    update: XOR<SessionUpdateInput, SessionUncheckedUpdateInput>
  }

  /**
   * Session delete
   */
  export type SessionDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Session
     */
    select?: SessionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Session
     */
    omit?: SessionOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: SessionInclude<ExtArgs> | null
    /**
     * Filter which Session to delete.
     */
    where: SessionWhereUniqueInput
  }

  /**
   * Session deleteMany
   */
  export type SessionDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Sessions to delete
     */
    where?: SessionWhereInput
    /**
     * Limit how many Sessions to delete.
     */
    limit?: number
  }

  /**
   * Session without action
   */
  export type SessionDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Session
     */
    select?: SessionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Session
     */
    omit?: SessionOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: SessionInclude<ExtArgs> | null
  }


  /**
   * Model Account
   */

  export type AggregateAccount = {
    _count: AccountCountAggregateOutputType | null
    _min: AccountMinAggregateOutputType | null
    _max: AccountMaxAggregateOutputType | null
  }

  export type AccountMinAggregateOutputType = {
    id: string | null
    accountId: string | null
    providerId: string | null
    userId: string | null
    accessToken: string | null
    refreshToken: string | null
    idToken: string | null
    accessTokenExpiresAt: Date | null
    refreshTokenExpiresAt: Date | null
    scope: string | null
    password: string | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type AccountMaxAggregateOutputType = {
    id: string | null
    accountId: string | null
    providerId: string | null
    userId: string | null
    accessToken: string | null
    refreshToken: string | null
    idToken: string | null
    accessTokenExpiresAt: Date | null
    refreshTokenExpiresAt: Date | null
    scope: string | null
    password: string | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type AccountCountAggregateOutputType = {
    id: number
    accountId: number
    providerId: number
    userId: number
    accessToken: number
    refreshToken: number
    idToken: number
    accessTokenExpiresAt: number
    refreshTokenExpiresAt: number
    scope: number
    password: number
    createdAt: number
    updatedAt: number
    _all: number
  }


  export type AccountMinAggregateInputType = {
    id?: true
    accountId?: true
    providerId?: true
    userId?: true
    accessToken?: true
    refreshToken?: true
    idToken?: true
    accessTokenExpiresAt?: true
    refreshTokenExpiresAt?: true
    scope?: true
    password?: true
    createdAt?: true
    updatedAt?: true
  }

  export type AccountMaxAggregateInputType = {
    id?: true
    accountId?: true
    providerId?: true
    userId?: true
    accessToken?: true
    refreshToken?: true
    idToken?: true
    accessTokenExpiresAt?: true
    refreshTokenExpiresAt?: true
    scope?: true
    password?: true
    createdAt?: true
    updatedAt?: true
  }

  export type AccountCountAggregateInputType = {
    id?: true
    accountId?: true
    providerId?: true
    userId?: true
    accessToken?: true
    refreshToken?: true
    idToken?: true
    accessTokenExpiresAt?: true
    refreshTokenExpiresAt?: true
    scope?: true
    password?: true
    createdAt?: true
    updatedAt?: true
    _all?: true
  }

  export type AccountAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Account to aggregate.
     */
    where?: AccountWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Accounts to fetch.
     */
    orderBy?: AccountOrderByWithRelationInput | AccountOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: AccountWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Accounts from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Accounts.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned Accounts
    **/
    _count?: true | AccountCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: AccountMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: AccountMaxAggregateInputType
  }

  export type GetAccountAggregateType<T extends AccountAggregateArgs> = {
        [P in keyof T & keyof AggregateAccount]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateAccount[P]>
      : GetScalarType<T[P], AggregateAccount[P]>
  }




  export type AccountGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: AccountWhereInput
    orderBy?: AccountOrderByWithAggregationInput | AccountOrderByWithAggregationInput[]
    by: AccountScalarFieldEnum[] | AccountScalarFieldEnum
    having?: AccountScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: AccountCountAggregateInputType | true
    _min?: AccountMinAggregateInputType
    _max?: AccountMaxAggregateInputType
  }

  export type AccountGroupByOutputType = {
    id: string
    accountId: string
    providerId: string
    userId: string
    accessToken: string | null
    refreshToken: string | null
    idToken: string | null
    accessTokenExpiresAt: Date | null
    refreshTokenExpiresAt: Date | null
    scope: string | null
    password: string | null
    createdAt: Date
    updatedAt: Date
    _count: AccountCountAggregateOutputType | null
    _min: AccountMinAggregateOutputType | null
    _max: AccountMaxAggregateOutputType | null
  }

  type GetAccountGroupByPayload<T extends AccountGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<AccountGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof AccountGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], AccountGroupByOutputType[P]>
            : GetScalarType<T[P], AccountGroupByOutputType[P]>
        }
      >
    >


  export type AccountSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    accountId?: boolean
    providerId?: boolean
    userId?: boolean
    accessToken?: boolean
    refreshToken?: boolean
    idToken?: boolean
    accessTokenExpiresAt?: boolean
    refreshTokenExpiresAt?: boolean
    scope?: boolean
    password?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    user?: boolean | UserDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["account"]>

  export type AccountSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    accountId?: boolean
    providerId?: boolean
    userId?: boolean
    accessToken?: boolean
    refreshToken?: boolean
    idToken?: boolean
    accessTokenExpiresAt?: boolean
    refreshTokenExpiresAt?: boolean
    scope?: boolean
    password?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    user?: boolean | UserDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["account"]>

  export type AccountSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    accountId?: boolean
    providerId?: boolean
    userId?: boolean
    accessToken?: boolean
    refreshToken?: boolean
    idToken?: boolean
    accessTokenExpiresAt?: boolean
    refreshTokenExpiresAt?: boolean
    scope?: boolean
    password?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    user?: boolean | UserDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["account"]>

  export type AccountSelectScalar = {
    id?: boolean
    accountId?: boolean
    providerId?: boolean
    userId?: boolean
    accessToken?: boolean
    refreshToken?: boolean
    idToken?: boolean
    accessTokenExpiresAt?: boolean
    refreshTokenExpiresAt?: boolean
    scope?: boolean
    password?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }

  export type AccountOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "accountId" | "providerId" | "userId" | "accessToken" | "refreshToken" | "idToken" | "accessTokenExpiresAt" | "refreshTokenExpiresAt" | "scope" | "password" | "createdAt" | "updatedAt", ExtArgs["result"]["account"]>
  export type AccountInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    user?: boolean | UserDefaultArgs<ExtArgs>
  }
  export type AccountIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    user?: boolean | UserDefaultArgs<ExtArgs>
  }
  export type AccountIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    user?: boolean | UserDefaultArgs<ExtArgs>
  }

  export type $AccountPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "Account"
    objects: {
      user: Prisma.$UserPayload<ExtArgs>
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      accountId: string
      providerId: string
      userId: string
      accessToken: string | null
      refreshToken: string | null
      idToken: string | null
      accessTokenExpiresAt: Date | null
      refreshTokenExpiresAt: Date | null
      scope: string | null
      password: string | null
      createdAt: Date
      updatedAt: Date
    }, ExtArgs["result"]["account"]>
    composites: {}
  }

  type AccountGetPayload<S extends boolean | null | undefined | AccountDefaultArgs> = $Result.GetResult<Prisma.$AccountPayload, S>

  type AccountCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<AccountFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: AccountCountAggregateInputType | true
    }

  export interface AccountDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['Account'], meta: { name: 'Account' } }
    /**
     * Find zero or one Account that matches the filter.
     * @param {AccountFindUniqueArgs} args - Arguments to find a Account
     * @example
     * // Get one Account
     * const account = await prisma.account.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends AccountFindUniqueArgs>(args: SelectSubset<T, AccountFindUniqueArgs<ExtArgs>>): Prisma__AccountClient<$Result.GetResult<Prisma.$AccountPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one Account that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {AccountFindUniqueOrThrowArgs} args - Arguments to find a Account
     * @example
     * // Get one Account
     * const account = await prisma.account.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends AccountFindUniqueOrThrowArgs>(args: SelectSubset<T, AccountFindUniqueOrThrowArgs<ExtArgs>>): Prisma__AccountClient<$Result.GetResult<Prisma.$AccountPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Account that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AccountFindFirstArgs} args - Arguments to find a Account
     * @example
     * // Get one Account
     * const account = await prisma.account.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends AccountFindFirstArgs>(args?: SelectSubset<T, AccountFindFirstArgs<ExtArgs>>): Prisma__AccountClient<$Result.GetResult<Prisma.$AccountPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Account that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AccountFindFirstOrThrowArgs} args - Arguments to find a Account
     * @example
     * // Get one Account
     * const account = await prisma.account.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends AccountFindFirstOrThrowArgs>(args?: SelectSubset<T, AccountFindFirstOrThrowArgs<ExtArgs>>): Prisma__AccountClient<$Result.GetResult<Prisma.$AccountPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more Accounts that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AccountFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all Accounts
     * const accounts = await prisma.account.findMany()
     * 
     * // Get first 10 Accounts
     * const accounts = await prisma.account.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const accountWithIdOnly = await prisma.account.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends AccountFindManyArgs>(args?: SelectSubset<T, AccountFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$AccountPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a Account.
     * @param {AccountCreateArgs} args - Arguments to create a Account.
     * @example
     * // Create one Account
     * const Account = await prisma.account.create({
     *   data: {
     *     // ... data to create a Account
     *   }
     * })
     * 
     */
    create<T extends AccountCreateArgs>(args: SelectSubset<T, AccountCreateArgs<ExtArgs>>): Prisma__AccountClient<$Result.GetResult<Prisma.$AccountPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many Accounts.
     * @param {AccountCreateManyArgs} args - Arguments to create many Accounts.
     * @example
     * // Create many Accounts
     * const account = await prisma.account.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends AccountCreateManyArgs>(args?: SelectSubset<T, AccountCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many Accounts and returns the data saved in the database.
     * @param {AccountCreateManyAndReturnArgs} args - Arguments to create many Accounts.
     * @example
     * // Create many Accounts
     * const account = await prisma.account.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many Accounts and only return the `id`
     * const accountWithIdOnly = await prisma.account.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends AccountCreateManyAndReturnArgs>(args?: SelectSubset<T, AccountCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$AccountPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a Account.
     * @param {AccountDeleteArgs} args - Arguments to delete one Account.
     * @example
     * // Delete one Account
     * const Account = await prisma.account.delete({
     *   where: {
     *     // ... filter to delete one Account
     *   }
     * })
     * 
     */
    delete<T extends AccountDeleteArgs>(args: SelectSubset<T, AccountDeleteArgs<ExtArgs>>): Prisma__AccountClient<$Result.GetResult<Prisma.$AccountPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one Account.
     * @param {AccountUpdateArgs} args - Arguments to update one Account.
     * @example
     * // Update one Account
     * const account = await prisma.account.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends AccountUpdateArgs>(args: SelectSubset<T, AccountUpdateArgs<ExtArgs>>): Prisma__AccountClient<$Result.GetResult<Prisma.$AccountPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more Accounts.
     * @param {AccountDeleteManyArgs} args - Arguments to filter Accounts to delete.
     * @example
     * // Delete a few Accounts
     * const { count } = await prisma.account.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends AccountDeleteManyArgs>(args?: SelectSubset<T, AccountDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Accounts.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AccountUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many Accounts
     * const account = await prisma.account.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends AccountUpdateManyArgs>(args: SelectSubset<T, AccountUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Accounts and returns the data updated in the database.
     * @param {AccountUpdateManyAndReturnArgs} args - Arguments to update many Accounts.
     * @example
     * // Update many Accounts
     * const account = await prisma.account.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more Accounts and only return the `id`
     * const accountWithIdOnly = await prisma.account.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends AccountUpdateManyAndReturnArgs>(args: SelectSubset<T, AccountUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$AccountPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one Account.
     * @param {AccountUpsertArgs} args - Arguments to update or create a Account.
     * @example
     * // Update or create a Account
     * const account = await prisma.account.upsert({
     *   create: {
     *     // ... data to create a Account
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the Account we want to update
     *   }
     * })
     */
    upsert<T extends AccountUpsertArgs>(args: SelectSubset<T, AccountUpsertArgs<ExtArgs>>): Prisma__AccountClient<$Result.GetResult<Prisma.$AccountPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of Accounts.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AccountCountArgs} args - Arguments to filter Accounts to count.
     * @example
     * // Count the number of Accounts
     * const count = await prisma.account.count({
     *   where: {
     *     // ... the filter for the Accounts we want to count
     *   }
     * })
    **/
    count<T extends AccountCountArgs>(
      args?: Subset<T, AccountCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], AccountCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a Account.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AccountAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends AccountAggregateArgs>(args: Subset<T, AccountAggregateArgs>): Prisma.PrismaPromise<GetAccountAggregateType<T>>

    /**
     * Group by Account.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AccountGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends AccountGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: AccountGroupByArgs['orderBy'] }
        : { orderBy?: AccountGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, AccountGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetAccountGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the Account model
   */
  readonly fields: AccountFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for Account.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__AccountClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    user<T extends UserDefaultArgs<ExtArgs> = {}>(args?: Subset<T, UserDefaultArgs<ExtArgs>>): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the Account model
   */
  interface AccountFieldRefs {
    readonly id: FieldRef<"Account", 'String'>
    readonly accountId: FieldRef<"Account", 'String'>
    readonly providerId: FieldRef<"Account", 'String'>
    readonly userId: FieldRef<"Account", 'String'>
    readonly accessToken: FieldRef<"Account", 'String'>
    readonly refreshToken: FieldRef<"Account", 'String'>
    readonly idToken: FieldRef<"Account", 'String'>
    readonly accessTokenExpiresAt: FieldRef<"Account", 'DateTime'>
    readonly refreshTokenExpiresAt: FieldRef<"Account", 'DateTime'>
    readonly scope: FieldRef<"Account", 'String'>
    readonly password: FieldRef<"Account", 'String'>
    readonly createdAt: FieldRef<"Account", 'DateTime'>
    readonly updatedAt: FieldRef<"Account", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * Account findUnique
   */
  export type AccountFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Account
     */
    select?: AccountSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Account
     */
    omit?: AccountOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: AccountInclude<ExtArgs> | null
    /**
     * Filter, which Account to fetch.
     */
    where: AccountWhereUniqueInput
  }

  /**
   * Account findUniqueOrThrow
   */
  export type AccountFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Account
     */
    select?: AccountSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Account
     */
    omit?: AccountOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: AccountInclude<ExtArgs> | null
    /**
     * Filter, which Account to fetch.
     */
    where: AccountWhereUniqueInput
  }

  /**
   * Account findFirst
   */
  export type AccountFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Account
     */
    select?: AccountSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Account
     */
    omit?: AccountOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: AccountInclude<ExtArgs> | null
    /**
     * Filter, which Account to fetch.
     */
    where?: AccountWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Accounts to fetch.
     */
    orderBy?: AccountOrderByWithRelationInput | AccountOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Accounts.
     */
    cursor?: AccountWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Accounts from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Accounts.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Accounts.
     */
    distinct?: AccountScalarFieldEnum | AccountScalarFieldEnum[]
  }

  /**
   * Account findFirstOrThrow
   */
  export type AccountFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Account
     */
    select?: AccountSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Account
     */
    omit?: AccountOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: AccountInclude<ExtArgs> | null
    /**
     * Filter, which Account to fetch.
     */
    where?: AccountWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Accounts to fetch.
     */
    orderBy?: AccountOrderByWithRelationInput | AccountOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Accounts.
     */
    cursor?: AccountWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Accounts from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Accounts.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Accounts.
     */
    distinct?: AccountScalarFieldEnum | AccountScalarFieldEnum[]
  }

  /**
   * Account findMany
   */
  export type AccountFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Account
     */
    select?: AccountSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Account
     */
    omit?: AccountOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: AccountInclude<ExtArgs> | null
    /**
     * Filter, which Accounts to fetch.
     */
    where?: AccountWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Accounts to fetch.
     */
    orderBy?: AccountOrderByWithRelationInput | AccountOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing Accounts.
     */
    cursor?: AccountWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Accounts from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Accounts.
     */
    skip?: number
    distinct?: AccountScalarFieldEnum | AccountScalarFieldEnum[]
  }

  /**
   * Account create
   */
  export type AccountCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Account
     */
    select?: AccountSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Account
     */
    omit?: AccountOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: AccountInclude<ExtArgs> | null
    /**
     * The data needed to create a Account.
     */
    data: XOR<AccountCreateInput, AccountUncheckedCreateInput>
  }

  /**
   * Account createMany
   */
  export type AccountCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many Accounts.
     */
    data: AccountCreateManyInput | AccountCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * Account createManyAndReturn
   */
  export type AccountCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Account
     */
    select?: AccountSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Account
     */
    omit?: AccountOmit<ExtArgs> | null
    /**
     * The data used to create many Accounts.
     */
    data: AccountCreateManyInput | AccountCreateManyInput[]
    skipDuplicates?: boolean
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: AccountIncludeCreateManyAndReturn<ExtArgs> | null
  }

  /**
   * Account update
   */
  export type AccountUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Account
     */
    select?: AccountSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Account
     */
    omit?: AccountOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: AccountInclude<ExtArgs> | null
    /**
     * The data needed to update a Account.
     */
    data: XOR<AccountUpdateInput, AccountUncheckedUpdateInput>
    /**
     * Choose, which Account to update.
     */
    where: AccountWhereUniqueInput
  }

  /**
   * Account updateMany
   */
  export type AccountUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update Accounts.
     */
    data: XOR<AccountUpdateManyMutationInput, AccountUncheckedUpdateManyInput>
    /**
     * Filter which Accounts to update
     */
    where?: AccountWhereInput
    /**
     * Limit how many Accounts to update.
     */
    limit?: number
  }

  /**
   * Account updateManyAndReturn
   */
  export type AccountUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Account
     */
    select?: AccountSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Account
     */
    omit?: AccountOmit<ExtArgs> | null
    /**
     * The data used to update Accounts.
     */
    data: XOR<AccountUpdateManyMutationInput, AccountUncheckedUpdateManyInput>
    /**
     * Filter which Accounts to update
     */
    where?: AccountWhereInput
    /**
     * Limit how many Accounts to update.
     */
    limit?: number
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: AccountIncludeUpdateManyAndReturn<ExtArgs> | null
  }

  /**
   * Account upsert
   */
  export type AccountUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Account
     */
    select?: AccountSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Account
     */
    omit?: AccountOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: AccountInclude<ExtArgs> | null
    /**
     * The filter to search for the Account to update in case it exists.
     */
    where: AccountWhereUniqueInput
    /**
     * In case the Account found by the `where` argument doesn't exist, create a new Account with this data.
     */
    create: XOR<AccountCreateInput, AccountUncheckedCreateInput>
    /**
     * In case the Account was found with the provided `where` argument, update it with this data.
     */
    update: XOR<AccountUpdateInput, AccountUncheckedUpdateInput>
  }

  /**
   * Account delete
   */
  export type AccountDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Account
     */
    select?: AccountSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Account
     */
    omit?: AccountOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: AccountInclude<ExtArgs> | null
    /**
     * Filter which Account to delete.
     */
    where: AccountWhereUniqueInput
  }

  /**
   * Account deleteMany
   */
  export type AccountDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Accounts to delete
     */
    where?: AccountWhereInput
    /**
     * Limit how many Accounts to delete.
     */
    limit?: number
  }

  /**
   * Account without action
   */
  export type AccountDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Account
     */
    select?: AccountSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Account
     */
    omit?: AccountOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: AccountInclude<ExtArgs> | null
  }


  /**
   * Model Verification
   */

  export type AggregateVerification = {
    _count: VerificationCountAggregateOutputType | null
    _min: VerificationMinAggregateOutputType | null
    _max: VerificationMaxAggregateOutputType | null
  }

  export type VerificationMinAggregateOutputType = {
    id: string | null
    identifier: string | null
    value: string | null
    expiresAt: Date | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type VerificationMaxAggregateOutputType = {
    id: string | null
    identifier: string | null
    value: string | null
    expiresAt: Date | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type VerificationCountAggregateOutputType = {
    id: number
    identifier: number
    value: number
    expiresAt: number
    createdAt: number
    updatedAt: number
    _all: number
  }


  export type VerificationMinAggregateInputType = {
    id?: true
    identifier?: true
    value?: true
    expiresAt?: true
    createdAt?: true
    updatedAt?: true
  }

  export type VerificationMaxAggregateInputType = {
    id?: true
    identifier?: true
    value?: true
    expiresAt?: true
    createdAt?: true
    updatedAt?: true
  }

  export type VerificationCountAggregateInputType = {
    id?: true
    identifier?: true
    value?: true
    expiresAt?: true
    createdAt?: true
    updatedAt?: true
    _all?: true
  }

  export type VerificationAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Verification to aggregate.
     */
    where?: VerificationWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Verifications to fetch.
     */
    orderBy?: VerificationOrderByWithRelationInput | VerificationOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: VerificationWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Verifications from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Verifications.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned Verifications
    **/
    _count?: true | VerificationCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: VerificationMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: VerificationMaxAggregateInputType
  }

  export type GetVerificationAggregateType<T extends VerificationAggregateArgs> = {
        [P in keyof T & keyof AggregateVerification]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateVerification[P]>
      : GetScalarType<T[P], AggregateVerification[P]>
  }




  export type VerificationGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: VerificationWhereInput
    orderBy?: VerificationOrderByWithAggregationInput | VerificationOrderByWithAggregationInput[]
    by: VerificationScalarFieldEnum[] | VerificationScalarFieldEnum
    having?: VerificationScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: VerificationCountAggregateInputType | true
    _min?: VerificationMinAggregateInputType
    _max?: VerificationMaxAggregateInputType
  }

  export type VerificationGroupByOutputType = {
    id: string
    identifier: string
    value: string
    expiresAt: Date
    createdAt: Date
    updatedAt: Date
    _count: VerificationCountAggregateOutputType | null
    _min: VerificationMinAggregateOutputType | null
    _max: VerificationMaxAggregateOutputType | null
  }

  type GetVerificationGroupByPayload<T extends VerificationGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<VerificationGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof VerificationGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], VerificationGroupByOutputType[P]>
            : GetScalarType<T[P], VerificationGroupByOutputType[P]>
        }
      >
    >


  export type VerificationSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    identifier?: boolean
    value?: boolean
    expiresAt?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }, ExtArgs["result"]["verification"]>

  export type VerificationSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    identifier?: boolean
    value?: boolean
    expiresAt?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }, ExtArgs["result"]["verification"]>

  export type VerificationSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    identifier?: boolean
    value?: boolean
    expiresAt?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }, ExtArgs["result"]["verification"]>

  export type VerificationSelectScalar = {
    id?: boolean
    identifier?: boolean
    value?: boolean
    expiresAt?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }

  export type VerificationOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "identifier" | "value" | "expiresAt" | "createdAt" | "updatedAt", ExtArgs["result"]["verification"]>

  export type $VerificationPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "Verification"
    objects: {}
    scalars: $Extensions.GetPayloadResult<{
      id: string
      identifier: string
      value: string
      expiresAt: Date
      createdAt: Date
      updatedAt: Date
    }, ExtArgs["result"]["verification"]>
    composites: {}
  }

  type VerificationGetPayload<S extends boolean | null | undefined | VerificationDefaultArgs> = $Result.GetResult<Prisma.$VerificationPayload, S>

  type VerificationCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<VerificationFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: VerificationCountAggregateInputType | true
    }

  export interface VerificationDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['Verification'], meta: { name: 'Verification' } }
    /**
     * Find zero or one Verification that matches the filter.
     * @param {VerificationFindUniqueArgs} args - Arguments to find a Verification
     * @example
     * // Get one Verification
     * const verification = await prisma.verification.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends VerificationFindUniqueArgs>(args: SelectSubset<T, VerificationFindUniqueArgs<ExtArgs>>): Prisma__VerificationClient<$Result.GetResult<Prisma.$VerificationPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one Verification that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {VerificationFindUniqueOrThrowArgs} args - Arguments to find a Verification
     * @example
     * // Get one Verification
     * const verification = await prisma.verification.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends VerificationFindUniqueOrThrowArgs>(args: SelectSubset<T, VerificationFindUniqueOrThrowArgs<ExtArgs>>): Prisma__VerificationClient<$Result.GetResult<Prisma.$VerificationPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Verification that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {VerificationFindFirstArgs} args - Arguments to find a Verification
     * @example
     * // Get one Verification
     * const verification = await prisma.verification.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends VerificationFindFirstArgs>(args?: SelectSubset<T, VerificationFindFirstArgs<ExtArgs>>): Prisma__VerificationClient<$Result.GetResult<Prisma.$VerificationPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Verification that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {VerificationFindFirstOrThrowArgs} args - Arguments to find a Verification
     * @example
     * // Get one Verification
     * const verification = await prisma.verification.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends VerificationFindFirstOrThrowArgs>(args?: SelectSubset<T, VerificationFindFirstOrThrowArgs<ExtArgs>>): Prisma__VerificationClient<$Result.GetResult<Prisma.$VerificationPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more Verifications that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {VerificationFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all Verifications
     * const verifications = await prisma.verification.findMany()
     * 
     * // Get first 10 Verifications
     * const verifications = await prisma.verification.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const verificationWithIdOnly = await prisma.verification.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends VerificationFindManyArgs>(args?: SelectSubset<T, VerificationFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$VerificationPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a Verification.
     * @param {VerificationCreateArgs} args - Arguments to create a Verification.
     * @example
     * // Create one Verification
     * const Verification = await prisma.verification.create({
     *   data: {
     *     // ... data to create a Verification
     *   }
     * })
     * 
     */
    create<T extends VerificationCreateArgs>(args: SelectSubset<T, VerificationCreateArgs<ExtArgs>>): Prisma__VerificationClient<$Result.GetResult<Prisma.$VerificationPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many Verifications.
     * @param {VerificationCreateManyArgs} args - Arguments to create many Verifications.
     * @example
     * // Create many Verifications
     * const verification = await prisma.verification.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends VerificationCreateManyArgs>(args?: SelectSubset<T, VerificationCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many Verifications and returns the data saved in the database.
     * @param {VerificationCreateManyAndReturnArgs} args - Arguments to create many Verifications.
     * @example
     * // Create many Verifications
     * const verification = await prisma.verification.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many Verifications and only return the `id`
     * const verificationWithIdOnly = await prisma.verification.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends VerificationCreateManyAndReturnArgs>(args?: SelectSubset<T, VerificationCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$VerificationPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a Verification.
     * @param {VerificationDeleteArgs} args - Arguments to delete one Verification.
     * @example
     * // Delete one Verification
     * const Verification = await prisma.verification.delete({
     *   where: {
     *     // ... filter to delete one Verification
     *   }
     * })
     * 
     */
    delete<T extends VerificationDeleteArgs>(args: SelectSubset<T, VerificationDeleteArgs<ExtArgs>>): Prisma__VerificationClient<$Result.GetResult<Prisma.$VerificationPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one Verification.
     * @param {VerificationUpdateArgs} args - Arguments to update one Verification.
     * @example
     * // Update one Verification
     * const verification = await prisma.verification.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends VerificationUpdateArgs>(args: SelectSubset<T, VerificationUpdateArgs<ExtArgs>>): Prisma__VerificationClient<$Result.GetResult<Prisma.$VerificationPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more Verifications.
     * @param {VerificationDeleteManyArgs} args - Arguments to filter Verifications to delete.
     * @example
     * // Delete a few Verifications
     * const { count } = await prisma.verification.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends VerificationDeleteManyArgs>(args?: SelectSubset<T, VerificationDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Verifications.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {VerificationUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many Verifications
     * const verification = await prisma.verification.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends VerificationUpdateManyArgs>(args: SelectSubset<T, VerificationUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Verifications and returns the data updated in the database.
     * @param {VerificationUpdateManyAndReturnArgs} args - Arguments to update many Verifications.
     * @example
     * // Update many Verifications
     * const verification = await prisma.verification.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more Verifications and only return the `id`
     * const verificationWithIdOnly = await prisma.verification.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends VerificationUpdateManyAndReturnArgs>(args: SelectSubset<T, VerificationUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$VerificationPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one Verification.
     * @param {VerificationUpsertArgs} args - Arguments to update or create a Verification.
     * @example
     * // Update or create a Verification
     * const verification = await prisma.verification.upsert({
     *   create: {
     *     // ... data to create a Verification
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the Verification we want to update
     *   }
     * })
     */
    upsert<T extends VerificationUpsertArgs>(args: SelectSubset<T, VerificationUpsertArgs<ExtArgs>>): Prisma__VerificationClient<$Result.GetResult<Prisma.$VerificationPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of Verifications.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {VerificationCountArgs} args - Arguments to filter Verifications to count.
     * @example
     * // Count the number of Verifications
     * const count = await prisma.verification.count({
     *   where: {
     *     // ... the filter for the Verifications we want to count
     *   }
     * })
    **/
    count<T extends VerificationCountArgs>(
      args?: Subset<T, VerificationCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], VerificationCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a Verification.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {VerificationAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends VerificationAggregateArgs>(args: Subset<T, VerificationAggregateArgs>): Prisma.PrismaPromise<GetVerificationAggregateType<T>>

    /**
     * Group by Verification.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {VerificationGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends VerificationGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: VerificationGroupByArgs['orderBy'] }
        : { orderBy?: VerificationGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, VerificationGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetVerificationGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the Verification model
   */
  readonly fields: VerificationFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for Verification.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__VerificationClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the Verification model
   */
  interface VerificationFieldRefs {
    readonly id: FieldRef<"Verification", 'String'>
    readonly identifier: FieldRef<"Verification", 'String'>
    readonly value: FieldRef<"Verification", 'String'>
    readonly expiresAt: FieldRef<"Verification", 'DateTime'>
    readonly createdAt: FieldRef<"Verification", 'DateTime'>
    readonly updatedAt: FieldRef<"Verification", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * Verification findUnique
   */
  export type VerificationFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Verification
     */
    select?: VerificationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Verification
     */
    omit?: VerificationOmit<ExtArgs> | null
    /**
     * Filter, which Verification to fetch.
     */
    where: VerificationWhereUniqueInput
  }

  /**
   * Verification findUniqueOrThrow
   */
  export type VerificationFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Verification
     */
    select?: VerificationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Verification
     */
    omit?: VerificationOmit<ExtArgs> | null
    /**
     * Filter, which Verification to fetch.
     */
    where: VerificationWhereUniqueInput
  }

  /**
   * Verification findFirst
   */
  export type VerificationFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Verification
     */
    select?: VerificationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Verification
     */
    omit?: VerificationOmit<ExtArgs> | null
    /**
     * Filter, which Verification to fetch.
     */
    where?: VerificationWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Verifications to fetch.
     */
    orderBy?: VerificationOrderByWithRelationInput | VerificationOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Verifications.
     */
    cursor?: VerificationWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Verifications from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Verifications.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Verifications.
     */
    distinct?: VerificationScalarFieldEnum | VerificationScalarFieldEnum[]
  }

  /**
   * Verification findFirstOrThrow
   */
  export type VerificationFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Verification
     */
    select?: VerificationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Verification
     */
    omit?: VerificationOmit<ExtArgs> | null
    /**
     * Filter, which Verification to fetch.
     */
    where?: VerificationWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Verifications to fetch.
     */
    orderBy?: VerificationOrderByWithRelationInput | VerificationOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Verifications.
     */
    cursor?: VerificationWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Verifications from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Verifications.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Verifications.
     */
    distinct?: VerificationScalarFieldEnum | VerificationScalarFieldEnum[]
  }

  /**
   * Verification findMany
   */
  export type VerificationFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Verification
     */
    select?: VerificationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Verification
     */
    omit?: VerificationOmit<ExtArgs> | null
    /**
     * Filter, which Verifications to fetch.
     */
    where?: VerificationWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Verifications to fetch.
     */
    orderBy?: VerificationOrderByWithRelationInput | VerificationOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing Verifications.
     */
    cursor?: VerificationWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Verifications from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Verifications.
     */
    skip?: number
    distinct?: VerificationScalarFieldEnum | VerificationScalarFieldEnum[]
  }

  /**
   * Verification create
   */
  export type VerificationCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Verification
     */
    select?: VerificationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Verification
     */
    omit?: VerificationOmit<ExtArgs> | null
    /**
     * The data needed to create a Verification.
     */
    data: XOR<VerificationCreateInput, VerificationUncheckedCreateInput>
  }

  /**
   * Verification createMany
   */
  export type VerificationCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many Verifications.
     */
    data: VerificationCreateManyInput | VerificationCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * Verification createManyAndReturn
   */
  export type VerificationCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Verification
     */
    select?: VerificationSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Verification
     */
    omit?: VerificationOmit<ExtArgs> | null
    /**
     * The data used to create many Verifications.
     */
    data: VerificationCreateManyInput | VerificationCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * Verification update
   */
  export type VerificationUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Verification
     */
    select?: VerificationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Verification
     */
    omit?: VerificationOmit<ExtArgs> | null
    /**
     * The data needed to update a Verification.
     */
    data: XOR<VerificationUpdateInput, VerificationUncheckedUpdateInput>
    /**
     * Choose, which Verification to update.
     */
    where: VerificationWhereUniqueInput
  }

  /**
   * Verification updateMany
   */
  export type VerificationUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update Verifications.
     */
    data: XOR<VerificationUpdateManyMutationInput, VerificationUncheckedUpdateManyInput>
    /**
     * Filter which Verifications to update
     */
    where?: VerificationWhereInput
    /**
     * Limit how many Verifications to update.
     */
    limit?: number
  }

  /**
   * Verification updateManyAndReturn
   */
  export type VerificationUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Verification
     */
    select?: VerificationSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Verification
     */
    omit?: VerificationOmit<ExtArgs> | null
    /**
     * The data used to update Verifications.
     */
    data: XOR<VerificationUpdateManyMutationInput, VerificationUncheckedUpdateManyInput>
    /**
     * Filter which Verifications to update
     */
    where?: VerificationWhereInput
    /**
     * Limit how many Verifications to update.
     */
    limit?: number
  }

  /**
   * Verification upsert
   */
  export type VerificationUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Verification
     */
    select?: VerificationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Verification
     */
    omit?: VerificationOmit<ExtArgs> | null
    /**
     * The filter to search for the Verification to update in case it exists.
     */
    where: VerificationWhereUniqueInput
    /**
     * In case the Verification found by the `where` argument doesn't exist, create a new Verification with this data.
     */
    create: XOR<VerificationCreateInput, VerificationUncheckedCreateInput>
    /**
     * In case the Verification was found with the provided `where` argument, update it with this data.
     */
    update: XOR<VerificationUpdateInput, VerificationUncheckedUpdateInput>
  }

  /**
   * Verification delete
   */
  export type VerificationDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Verification
     */
    select?: VerificationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Verification
     */
    omit?: VerificationOmit<ExtArgs> | null
    /**
     * Filter which Verification to delete.
     */
    where: VerificationWhereUniqueInput
  }

  /**
   * Verification deleteMany
   */
  export type VerificationDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Verifications to delete
     */
    where?: VerificationWhereInput
    /**
     * Limit how many Verifications to delete.
     */
    limit?: number
  }

  /**
   * Verification without action
   */
  export type VerificationDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Verification
     */
    select?: VerificationSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Verification
     */
    omit?: VerificationOmit<ExtArgs> | null
  }


  /**
   * Model jwks
   */

  export type AggregateJwks = {
    _count: JwksCountAggregateOutputType | null
    _min: JwksMinAggregateOutputType | null
    _max: JwksMaxAggregateOutputType | null
  }

  export type JwksMinAggregateOutputType = {
    id: string | null
    publicKey: string | null
    privateKey: string | null
    createdAt: Date | null
    expiresAt: Date | null
    alg: string | null
    crv: string | null
  }

  export type JwksMaxAggregateOutputType = {
    id: string | null
    publicKey: string | null
    privateKey: string | null
    createdAt: Date | null
    expiresAt: Date | null
    alg: string | null
    crv: string | null
  }

  export type JwksCountAggregateOutputType = {
    id: number
    publicKey: number
    privateKey: number
    createdAt: number
    expiresAt: number
    alg: number
    crv: number
    _all: number
  }


  export type JwksMinAggregateInputType = {
    id?: true
    publicKey?: true
    privateKey?: true
    createdAt?: true
    expiresAt?: true
    alg?: true
    crv?: true
  }

  export type JwksMaxAggregateInputType = {
    id?: true
    publicKey?: true
    privateKey?: true
    createdAt?: true
    expiresAt?: true
    alg?: true
    crv?: true
  }

  export type JwksCountAggregateInputType = {
    id?: true
    publicKey?: true
    privateKey?: true
    createdAt?: true
    expiresAt?: true
    alg?: true
    crv?: true
    _all?: true
  }

  export type JwksAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which jwks to aggregate.
     */
    where?: jwksWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of jwks to fetch.
     */
    orderBy?: jwksOrderByWithRelationInput | jwksOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: jwksWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` jwks from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` jwks.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned jwks
    **/
    _count?: true | JwksCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: JwksMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: JwksMaxAggregateInputType
  }

  export type GetJwksAggregateType<T extends JwksAggregateArgs> = {
        [P in keyof T & keyof AggregateJwks]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateJwks[P]>
      : GetScalarType<T[P], AggregateJwks[P]>
  }




  export type jwksGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: jwksWhereInput
    orderBy?: jwksOrderByWithAggregationInput | jwksOrderByWithAggregationInput[]
    by: JwksScalarFieldEnum[] | JwksScalarFieldEnum
    having?: jwksScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: JwksCountAggregateInputType | true
    _min?: JwksMinAggregateInputType
    _max?: JwksMaxAggregateInputType
  }

  export type JwksGroupByOutputType = {
    id: string
    publicKey: string
    privateKey: string
    createdAt: Date
    expiresAt: Date | null
    alg: string | null
    crv: string | null
    _count: JwksCountAggregateOutputType | null
    _min: JwksMinAggregateOutputType | null
    _max: JwksMaxAggregateOutputType | null
  }

  type GetJwksGroupByPayload<T extends jwksGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<JwksGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof JwksGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], JwksGroupByOutputType[P]>
            : GetScalarType<T[P], JwksGroupByOutputType[P]>
        }
      >
    >


  export type jwksSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    publicKey?: boolean
    privateKey?: boolean
    createdAt?: boolean
    expiresAt?: boolean
    alg?: boolean
    crv?: boolean
  }, ExtArgs["result"]["jwks"]>

  export type jwksSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    publicKey?: boolean
    privateKey?: boolean
    createdAt?: boolean
    expiresAt?: boolean
    alg?: boolean
    crv?: boolean
  }, ExtArgs["result"]["jwks"]>

  export type jwksSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    publicKey?: boolean
    privateKey?: boolean
    createdAt?: boolean
    expiresAt?: boolean
    alg?: boolean
    crv?: boolean
  }, ExtArgs["result"]["jwks"]>

  export type jwksSelectScalar = {
    id?: boolean
    publicKey?: boolean
    privateKey?: boolean
    createdAt?: boolean
    expiresAt?: boolean
    alg?: boolean
    crv?: boolean
  }

  export type jwksOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "publicKey" | "privateKey" | "createdAt" | "expiresAt" | "alg" | "crv", ExtArgs["result"]["jwks"]>

  export type $jwksPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "jwks"
    objects: {}
    scalars: $Extensions.GetPayloadResult<{
      id: string
      publicKey: string
      privateKey: string
      createdAt: Date
      expiresAt: Date | null
      alg: string | null
      crv: string | null
    }, ExtArgs["result"]["jwks"]>
    composites: {}
  }

  type jwksGetPayload<S extends boolean | null | undefined | jwksDefaultArgs> = $Result.GetResult<Prisma.$jwksPayload, S>

  type jwksCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<jwksFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: JwksCountAggregateInputType | true
    }

  export interface jwksDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['jwks'], meta: { name: 'jwks' } }
    /**
     * Find zero or one Jwks that matches the filter.
     * @param {jwksFindUniqueArgs} args - Arguments to find a Jwks
     * @example
     * // Get one Jwks
     * const jwks = await prisma.jwks.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends jwksFindUniqueArgs>(args: SelectSubset<T, jwksFindUniqueArgs<ExtArgs>>): Prisma__jwksClient<$Result.GetResult<Prisma.$jwksPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one Jwks that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {jwksFindUniqueOrThrowArgs} args - Arguments to find a Jwks
     * @example
     * // Get one Jwks
     * const jwks = await prisma.jwks.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends jwksFindUniqueOrThrowArgs>(args: SelectSubset<T, jwksFindUniqueOrThrowArgs<ExtArgs>>): Prisma__jwksClient<$Result.GetResult<Prisma.$jwksPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Jwks that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {jwksFindFirstArgs} args - Arguments to find a Jwks
     * @example
     * // Get one Jwks
     * const jwks = await prisma.jwks.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends jwksFindFirstArgs>(args?: SelectSubset<T, jwksFindFirstArgs<ExtArgs>>): Prisma__jwksClient<$Result.GetResult<Prisma.$jwksPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Jwks that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {jwksFindFirstOrThrowArgs} args - Arguments to find a Jwks
     * @example
     * // Get one Jwks
     * const jwks = await prisma.jwks.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends jwksFindFirstOrThrowArgs>(args?: SelectSubset<T, jwksFindFirstOrThrowArgs<ExtArgs>>): Prisma__jwksClient<$Result.GetResult<Prisma.$jwksPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more Jwks that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {jwksFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all Jwks
     * const jwks = await prisma.jwks.findMany()
     * 
     * // Get first 10 Jwks
     * const jwks = await prisma.jwks.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const jwksWithIdOnly = await prisma.jwks.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends jwksFindManyArgs>(args?: SelectSubset<T, jwksFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$jwksPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a Jwks.
     * @param {jwksCreateArgs} args - Arguments to create a Jwks.
     * @example
     * // Create one Jwks
     * const Jwks = await prisma.jwks.create({
     *   data: {
     *     // ... data to create a Jwks
     *   }
     * })
     * 
     */
    create<T extends jwksCreateArgs>(args: SelectSubset<T, jwksCreateArgs<ExtArgs>>): Prisma__jwksClient<$Result.GetResult<Prisma.$jwksPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many Jwks.
     * @param {jwksCreateManyArgs} args - Arguments to create many Jwks.
     * @example
     * // Create many Jwks
     * const jwks = await prisma.jwks.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends jwksCreateManyArgs>(args?: SelectSubset<T, jwksCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many Jwks and returns the data saved in the database.
     * @param {jwksCreateManyAndReturnArgs} args - Arguments to create many Jwks.
     * @example
     * // Create many Jwks
     * const jwks = await prisma.jwks.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many Jwks and only return the `id`
     * const jwksWithIdOnly = await prisma.jwks.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends jwksCreateManyAndReturnArgs>(args?: SelectSubset<T, jwksCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$jwksPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a Jwks.
     * @param {jwksDeleteArgs} args - Arguments to delete one Jwks.
     * @example
     * // Delete one Jwks
     * const Jwks = await prisma.jwks.delete({
     *   where: {
     *     // ... filter to delete one Jwks
     *   }
     * })
     * 
     */
    delete<T extends jwksDeleteArgs>(args: SelectSubset<T, jwksDeleteArgs<ExtArgs>>): Prisma__jwksClient<$Result.GetResult<Prisma.$jwksPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one Jwks.
     * @param {jwksUpdateArgs} args - Arguments to update one Jwks.
     * @example
     * // Update one Jwks
     * const jwks = await prisma.jwks.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends jwksUpdateArgs>(args: SelectSubset<T, jwksUpdateArgs<ExtArgs>>): Prisma__jwksClient<$Result.GetResult<Prisma.$jwksPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more Jwks.
     * @param {jwksDeleteManyArgs} args - Arguments to filter Jwks to delete.
     * @example
     * // Delete a few Jwks
     * const { count } = await prisma.jwks.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends jwksDeleteManyArgs>(args?: SelectSubset<T, jwksDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Jwks.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {jwksUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many Jwks
     * const jwks = await prisma.jwks.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends jwksUpdateManyArgs>(args: SelectSubset<T, jwksUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Jwks and returns the data updated in the database.
     * @param {jwksUpdateManyAndReturnArgs} args - Arguments to update many Jwks.
     * @example
     * // Update many Jwks
     * const jwks = await prisma.jwks.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more Jwks and only return the `id`
     * const jwksWithIdOnly = await prisma.jwks.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends jwksUpdateManyAndReturnArgs>(args: SelectSubset<T, jwksUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$jwksPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one Jwks.
     * @param {jwksUpsertArgs} args - Arguments to update or create a Jwks.
     * @example
     * // Update or create a Jwks
     * const jwks = await prisma.jwks.upsert({
     *   create: {
     *     // ... data to create a Jwks
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the Jwks we want to update
     *   }
     * })
     */
    upsert<T extends jwksUpsertArgs>(args: SelectSubset<T, jwksUpsertArgs<ExtArgs>>): Prisma__jwksClient<$Result.GetResult<Prisma.$jwksPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of Jwks.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {jwksCountArgs} args - Arguments to filter Jwks to count.
     * @example
     * // Count the number of Jwks
     * const count = await prisma.jwks.count({
     *   where: {
     *     // ... the filter for the Jwks we want to count
     *   }
     * })
    **/
    count<T extends jwksCountArgs>(
      args?: Subset<T, jwksCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], JwksCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a Jwks.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {JwksAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends JwksAggregateArgs>(args: Subset<T, JwksAggregateArgs>): Prisma.PrismaPromise<GetJwksAggregateType<T>>

    /**
     * Group by Jwks.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {jwksGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends jwksGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: jwksGroupByArgs['orderBy'] }
        : { orderBy?: jwksGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, jwksGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetJwksGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the jwks model
   */
  readonly fields: jwksFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for jwks.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__jwksClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the jwks model
   */
  interface jwksFieldRefs {
    readonly id: FieldRef<"jwks", 'String'>
    readonly publicKey: FieldRef<"jwks", 'String'>
    readonly privateKey: FieldRef<"jwks", 'String'>
    readonly createdAt: FieldRef<"jwks", 'DateTime'>
    readonly expiresAt: FieldRef<"jwks", 'DateTime'>
    readonly alg: FieldRef<"jwks", 'String'>
    readonly crv: FieldRef<"jwks", 'String'>
  }
    

  // Custom InputTypes
  /**
   * jwks findUnique
   */
  export type jwksFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the jwks
     */
    select?: jwksSelect<ExtArgs> | null
    /**
     * Omit specific fields from the jwks
     */
    omit?: jwksOmit<ExtArgs> | null
    /**
     * Filter, which jwks to fetch.
     */
    where: jwksWhereUniqueInput
  }

  /**
   * jwks findUniqueOrThrow
   */
  export type jwksFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the jwks
     */
    select?: jwksSelect<ExtArgs> | null
    /**
     * Omit specific fields from the jwks
     */
    omit?: jwksOmit<ExtArgs> | null
    /**
     * Filter, which jwks to fetch.
     */
    where: jwksWhereUniqueInput
  }

  /**
   * jwks findFirst
   */
  export type jwksFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the jwks
     */
    select?: jwksSelect<ExtArgs> | null
    /**
     * Omit specific fields from the jwks
     */
    omit?: jwksOmit<ExtArgs> | null
    /**
     * Filter, which jwks to fetch.
     */
    where?: jwksWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of jwks to fetch.
     */
    orderBy?: jwksOrderByWithRelationInput | jwksOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for jwks.
     */
    cursor?: jwksWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` jwks from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` jwks.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of jwks.
     */
    distinct?: JwksScalarFieldEnum | JwksScalarFieldEnum[]
  }

  /**
   * jwks findFirstOrThrow
   */
  export type jwksFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the jwks
     */
    select?: jwksSelect<ExtArgs> | null
    /**
     * Omit specific fields from the jwks
     */
    omit?: jwksOmit<ExtArgs> | null
    /**
     * Filter, which jwks to fetch.
     */
    where?: jwksWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of jwks to fetch.
     */
    orderBy?: jwksOrderByWithRelationInput | jwksOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for jwks.
     */
    cursor?: jwksWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` jwks from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` jwks.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of jwks.
     */
    distinct?: JwksScalarFieldEnum | JwksScalarFieldEnum[]
  }

  /**
   * jwks findMany
   */
  export type jwksFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the jwks
     */
    select?: jwksSelect<ExtArgs> | null
    /**
     * Omit specific fields from the jwks
     */
    omit?: jwksOmit<ExtArgs> | null
    /**
     * Filter, which jwks to fetch.
     */
    where?: jwksWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of jwks to fetch.
     */
    orderBy?: jwksOrderByWithRelationInput | jwksOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing jwks.
     */
    cursor?: jwksWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` jwks from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` jwks.
     */
    skip?: number
    distinct?: JwksScalarFieldEnum | JwksScalarFieldEnum[]
  }

  /**
   * jwks create
   */
  export type jwksCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the jwks
     */
    select?: jwksSelect<ExtArgs> | null
    /**
     * Omit specific fields from the jwks
     */
    omit?: jwksOmit<ExtArgs> | null
    /**
     * The data needed to create a jwks.
     */
    data: XOR<jwksCreateInput, jwksUncheckedCreateInput>
  }

  /**
   * jwks createMany
   */
  export type jwksCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many jwks.
     */
    data: jwksCreateManyInput | jwksCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * jwks createManyAndReturn
   */
  export type jwksCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the jwks
     */
    select?: jwksSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the jwks
     */
    omit?: jwksOmit<ExtArgs> | null
    /**
     * The data used to create many jwks.
     */
    data: jwksCreateManyInput | jwksCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * jwks update
   */
  export type jwksUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the jwks
     */
    select?: jwksSelect<ExtArgs> | null
    /**
     * Omit specific fields from the jwks
     */
    omit?: jwksOmit<ExtArgs> | null
    /**
     * The data needed to update a jwks.
     */
    data: XOR<jwksUpdateInput, jwksUncheckedUpdateInput>
    /**
     * Choose, which jwks to update.
     */
    where: jwksWhereUniqueInput
  }

  /**
   * jwks updateMany
   */
  export type jwksUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update jwks.
     */
    data: XOR<jwksUpdateManyMutationInput, jwksUncheckedUpdateManyInput>
    /**
     * Filter which jwks to update
     */
    where?: jwksWhereInput
    /**
     * Limit how many jwks to update.
     */
    limit?: number
  }

  /**
   * jwks updateManyAndReturn
   */
  export type jwksUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the jwks
     */
    select?: jwksSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the jwks
     */
    omit?: jwksOmit<ExtArgs> | null
    /**
     * The data used to update jwks.
     */
    data: XOR<jwksUpdateManyMutationInput, jwksUncheckedUpdateManyInput>
    /**
     * Filter which jwks to update
     */
    where?: jwksWhereInput
    /**
     * Limit how many jwks to update.
     */
    limit?: number
  }

  /**
   * jwks upsert
   */
  export type jwksUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the jwks
     */
    select?: jwksSelect<ExtArgs> | null
    /**
     * Omit specific fields from the jwks
     */
    omit?: jwksOmit<ExtArgs> | null
    /**
     * The filter to search for the jwks to update in case it exists.
     */
    where: jwksWhereUniqueInput
    /**
     * In case the jwks found by the `where` argument doesn't exist, create a new jwks with this data.
     */
    create: XOR<jwksCreateInput, jwksUncheckedCreateInput>
    /**
     * In case the jwks was found with the provided `where` argument, update it with this data.
     */
    update: XOR<jwksUpdateInput, jwksUncheckedUpdateInput>
  }

  /**
   * jwks delete
   */
  export type jwksDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the jwks
     */
    select?: jwksSelect<ExtArgs> | null
    /**
     * Omit specific fields from the jwks
     */
    omit?: jwksOmit<ExtArgs> | null
    /**
     * Filter which jwks to delete.
     */
    where: jwksWhereUniqueInput
  }

  /**
   * jwks deleteMany
   */
  export type jwksDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which jwks to delete
     */
    where?: jwksWhereInput
    /**
     * Limit how many jwks to delete.
     */
    limit?: number
  }

  /**
   * jwks without action
   */
  export type jwksDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the jwks
     */
    select?: jwksSelect<ExtArgs> | null
    /**
     * Omit specific fields from the jwks
     */
    omit?: jwksOmit<ExtArgs> | null
  }


  /**
   * Model oauthClient
   */

  export type AggregateOauthClient = {
    _count: OauthClientCountAggregateOutputType | null
    _min: OauthClientMinAggregateOutputType | null
    _max: OauthClientMaxAggregateOutputType | null
  }

  export type OauthClientMinAggregateOutputType = {
    id: string | null
    clientId: string | null
    clientSecret: string | null
    clientDiscoveryId: string | null
    disabled: boolean | null
    skipConsent: boolean | null
    enableEndSession: boolean | null
    subjectType: string | null
    userId: string | null
    createdAt: Date | null
    updatedAt: Date | null
    name: string | null
    uri: string | null
    icon: string | null
    tos: string | null
    policy: string | null
    softwareId: string | null
    softwareVersion: string | null
    softwareStatement: string | null
    backchannelLogoutUri: string | null
    backchannelLogoutSessionRequired: boolean | null
    tokenEndpointAuthMethod: string | null
    applicationType: string | null
    jwks: string | null
    jwksUri: string | null
    requirePKCE: boolean | null
    dpopBoundAccessTokens: boolean | null
    referenceId: string | null
  }

  export type OauthClientMaxAggregateOutputType = {
    id: string | null
    clientId: string | null
    clientSecret: string | null
    clientDiscoveryId: string | null
    disabled: boolean | null
    skipConsent: boolean | null
    enableEndSession: boolean | null
    subjectType: string | null
    userId: string | null
    createdAt: Date | null
    updatedAt: Date | null
    name: string | null
    uri: string | null
    icon: string | null
    tos: string | null
    policy: string | null
    softwareId: string | null
    softwareVersion: string | null
    softwareStatement: string | null
    backchannelLogoutUri: string | null
    backchannelLogoutSessionRequired: boolean | null
    tokenEndpointAuthMethod: string | null
    applicationType: string | null
    jwks: string | null
    jwksUri: string | null
    requirePKCE: boolean | null
    dpopBoundAccessTokens: boolean | null
    referenceId: string | null
  }

  export type OauthClientCountAggregateOutputType = {
    id: number
    clientId: number
    clientSecret: number
    clientDiscoveryId: number
    disabled: number
    skipConsent: number
    enableEndSession: number
    subjectType: number
    scopes: number
    clientCredentialsScopes: number
    userId: number
    createdAt: number
    updatedAt: number
    name: number
    uri: number
    icon: number
    contacts: number
    tos: number
    policy: number
    softwareId: number
    softwareVersion: number
    softwareStatement: number
    redirectUris: number
    postLogoutRedirectUris: number
    backchannelLogoutUri: number
    backchannelLogoutSessionRequired: number
    tokenEndpointAuthMethod: number
    applicationType: number
    jwks: number
    jwksUri: number
    grantTypes: number
    responseTypes: number
    requirePKCE: number
    dpopBoundAccessTokens: number
    referenceId: number
    metadata: number
    _all: number
  }


  export type OauthClientMinAggregateInputType = {
    id?: true
    clientId?: true
    clientSecret?: true
    clientDiscoveryId?: true
    disabled?: true
    skipConsent?: true
    enableEndSession?: true
    subjectType?: true
    userId?: true
    createdAt?: true
    updatedAt?: true
    name?: true
    uri?: true
    icon?: true
    tos?: true
    policy?: true
    softwareId?: true
    softwareVersion?: true
    softwareStatement?: true
    backchannelLogoutUri?: true
    backchannelLogoutSessionRequired?: true
    tokenEndpointAuthMethod?: true
    applicationType?: true
    jwks?: true
    jwksUri?: true
    requirePKCE?: true
    dpopBoundAccessTokens?: true
    referenceId?: true
  }

  export type OauthClientMaxAggregateInputType = {
    id?: true
    clientId?: true
    clientSecret?: true
    clientDiscoveryId?: true
    disabled?: true
    skipConsent?: true
    enableEndSession?: true
    subjectType?: true
    userId?: true
    createdAt?: true
    updatedAt?: true
    name?: true
    uri?: true
    icon?: true
    tos?: true
    policy?: true
    softwareId?: true
    softwareVersion?: true
    softwareStatement?: true
    backchannelLogoutUri?: true
    backchannelLogoutSessionRequired?: true
    tokenEndpointAuthMethod?: true
    applicationType?: true
    jwks?: true
    jwksUri?: true
    requirePKCE?: true
    dpopBoundAccessTokens?: true
    referenceId?: true
  }

  export type OauthClientCountAggregateInputType = {
    id?: true
    clientId?: true
    clientSecret?: true
    clientDiscoveryId?: true
    disabled?: true
    skipConsent?: true
    enableEndSession?: true
    subjectType?: true
    scopes?: true
    clientCredentialsScopes?: true
    userId?: true
    createdAt?: true
    updatedAt?: true
    name?: true
    uri?: true
    icon?: true
    contacts?: true
    tos?: true
    policy?: true
    softwareId?: true
    softwareVersion?: true
    softwareStatement?: true
    redirectUris?: true
    postLogoutRedirectUris?: true
    backchannelLogoutUri?: true
    backchannelLogoutSessionRequired?: true
    tokenEndpointAuthMethod?: true
    applicationType?: true
    jwks?: true
    jwksUri?: true
    grantTypes?: true
    responseTypes?: true
    requirePKCE?: true
    dpopBoundAccessTokens?: true
    referenceId?: true
    metadata?: true
    _all?: true
  }

  export type OauthClientAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which oauthClient to aggregate.
     */
    where?: oauthClientWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of oauthClients to fetch.
     */
    orderBy?: oauthClientOrderByWithRelationInput | oauthClientOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: oauthClientWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` oauthClients from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` oauthClients.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned oauthClients
    **/
    _count?: true | OauthClientCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: OauthClientMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: OauthClientMaxAggregateInputType
  }

  export type GetOauthClientAggregateType<T extends OauthClientAggregateArgs> = {
        [P in keyof T & keyof AggregateOauthClient]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateOauthClient[P]>
      : GetScalarType<T[P], AggregateOauthClient[P]>
  }




  export type oauthClientGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: oauthClientWhereInput
    orderBy?: oauthClientOrderByWithAggregationInput | oauthClientOrderByWithAggregationInput[]
    by: OauthClientScalarFieldEnum[] | OauthClientScalarFieldEnum
    having?: oauthClientScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: OauthClientCountAggregateInputType | true
    _min?: OauthClientMinAggregateInputType
    _max?: OauthClientMaxAggregateInputType
  }

  export type OauthClientGroupByOutputType = {
    id: string
    clientId: string
    clientSecret: string | null
    clientDiscoveryId: string | null
    disabled: boolean | null
    skipConsent: boolean | null
    enableEndSession: boolean | null
    subjectType: string | null
    scopes: string[]
    clientCredentialsScopes: string[]
    userId: string | null
    createdAt: Date
    updatedAt: Date
    name: string | null
    uri: string | null
    icon: string | null
    contacts: string[]
    tos: string | null
    policy: string | null
    softwareId: string | null
    softwareVersion: string | null
    softwareStatement: string | null
    redirectUris: string[]
    postLogoutRedirectUris: string[]
    backchannelLogoutUri: string | null
    backchannelLogoutSessionRequired: boolean | null
    tokenEndpointAuthMethod: string | null
    applicationType: string | null
    jwks: string | null
    jwksUri: string | null
    grantTypes: string[]
    responseTypes: string[]
    requirePKCE: boolean | null
    dpopBoundAccessTokens: boolean | null
    referenceId: string | null
    metadata: JsonValue | null
    _count: OauthClientCountAggregateOutputType | null
    _min: OauthClientMinAggregateOutputType | null
    _max: OauthClientMaxAggregateOutputType | null
  }

  type GetOauthClientGroupByPayload<T extends oauthClientGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<OauthClientGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof OauthClientGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], OauthClientGroupByOutputType[P]>
            : GetScalarType<T[P], OauthClientGroupByOutputType[P]>
        }
      >
    >


  export type oauthClientSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    clientId?: boolean
    clientSecret?: boolean
    clientDiscoveryId?: boolean
    disabled?: boolean
    skipConsent?: boolean
    enableEndSession?: boolean
    subjectType?: boolean
    scopes?: boolean
    clientCredentialsScopes?: boolean
    userId?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    name?: boolean
    uri?: boolean
    icon?: boolean
    contacts?: boolean
    tos?: boolean
    policy?: boolean
    softwareId?: boolean
    softwareVersion?: boolean
    softwareStatement?: boolean
    redirectUris?: boolean
    postLogoutRedirectUris?: boolean
    backchannelLogoutUri?: boolean
    backchannelLogoutSessionRequired?: boolean
    tokenEndpointAuthMethod?: boolean
    applicationType?: boolean
    jwks?: boolean
    jwksUri?: boolean
    grantTypes?: boolean
    responseTypes?: boolean
    requirePKCE?: boolean
    dpopBoundAccessTokens?: boolean
    referenceId?: boolean
    metadata?: boolean
  }, ExtArgs["result"]["oauthClient"]>

  export type oauthClientSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    clientId?: boolean
    clientSecret?: boolean
    clientDiscoveryId?: boolean
    disabled?: boolean
    skipConsent?: boolean
    enableEndSession?: boolean
    subjectType?: boolean
    scopes?: boolean
    clientCredentialsScopes?: boolean
    userId?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    name?: boolean
    uri?: boolean
    icon?: boolean
    contacts?: boolean
    tos?: boolean
    policy?: boolean
    softwareId?: boolean
    softwareVersion?: boolean
    softwareStatement?: boolean
    redirectUris?: boolean
    postLogoutRedirectUris?: boolean
    backchannelLogoutUri?: boolean
    backchannelLogoutSessionRequired?: boolean
    tokenEndpointAuthMethod?: boolean
    applicationType?: boolean
    jwks?: boolean
    jwksUri?: boolean
    grantTypes?: boolean
    responseTypes?: boolean
    requirePKCE?: boolean
    dpopBoundAccessTokens?: boolean
    referenceId?: boolean
    metadata?: boolean
  }, ExtArgs["result"]["oauthClient"]>

  export type oauthClientSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    clientId?: boolean
    clientSecret?: boolean
    clientDiscoveryId?: boolean
    disabled?: boolean
    skipConsent?: boolean
    enableEndSession?: boolean
    subjectType?: boolean
    scopes?: boolean
    clientCredentialsScopes?: boolean
    userId?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    name?: boolean
    uri?: boolean
    icon?: boolean
    contacts?: boolean
    tos?: boolean
    policy?: boolean
    softwareId?: boolean
    softwareVersion?: boolean
    softwareStatement?: boolean
    redirectUris?: boolean
    postLogoutRedirectUris?: boolean
    backchannelLogoutUri?: boolean
    backchannelLogoutSessionRequired?: boolean
    tokenEndpointAuthMethod?: boolean
    applicationType?: boolean
    jwks?: boolean
    jwksUri?: boolean
    grantTypes?: boolean
    responseTypes?: boolean
    requirePKCE?: boolean
    dpopBoundAccessTokens?: boolean
    referenceId?: boolean
    metadata?: boolean
  }, ExtArgs["result"]["oauthClient"]>

  export type oauthClientSelectScalar = {
    id?: boolean
    clientId?: boolean
    clientSecret?: boolean
    clientDiscoveryId?: boolean
    disabled?: boolean
    skipConsent?: boolean
    enableEndSession?: boolean
    subjectType?: boolean
    scopes?: boolean
    clientCredentialsScopes?: boolean
    userId?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    name?: boolean
    uri?: boolean
    icon?: boolean
    contacts?: boolean
    tos?: boolean
    policy?: boolean
    softwareId?: boolean
    softwareVersion?: boolean
    softwareStatement?: boolean
    redirectUris?: boolean
    postLogoutRedirectUris?: boolean
    backchannelLogoutUri?: boolean
    backchannelLogoutSessionRequired?: boolean
    tokenEndpointAuthMethod?: boolean
    applicationType?: boolean
    jwks?: boolean
    jwksUri?: boolean
    grantTypes?: boolean
    responseTypes?: boolean
    requirePKCE?: boolean
    dpopBoundAccessTokens?: boolean
    referenceId?: boolean
    metadata?: boolean
  }

  export type oauthClientOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "clientId" | "clientSecret" | "clientDiscoveryId" | "disabled" | "skipConsent" | "enableEndSession" | "subjectType" | "scopes" | "clientCredentialsScopes" | "userId" | "createdAt" | "updatedAt" | "name" | "uri" | "icon" | "contacts" | "tos" | "policy" | "softwareId" | "softwareVersion" | "softwareStatement" | "redirectUris" | "postLogoutRedirectUris" | "backchannelLogoutUri" | "backchannelLogoutSessionRequired" | "tokenEndpointAuthMethod" | "applicationType" | "jwks" | "jwksUri" | "grantTypes" | "responseTypes" | "requirePKCE" | "dpopBoundAccessTokens" | "referenceId" | "metadata", ExtArgs["result"]["oauthClient"]>

  export type $oauthClientPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "oauthClient"
    objects: {}
    scalars: $Extensions.GetPayloadResult<{
      id: string
      clientId: string
      clientSecret: string | null
      clientDiscoveryId: string | null
      disabled: boolean | null
      skipConsent: boolean | null
      enableEndSession: boolean | null
      subjectType: string | null
      scopes: string[]
      clientCredentialsScopes: string[]
      userId: string | null
      createdAt: Date
      updatedAt: Date
      name: string | null
      uri: string | null
      icon: string | null
      contacts: string[]
      tos: string | null
      policy: string | null
      softwareId: string | null
      softwareVersion: string | null
      softwareStatement: string | null
      redirectUris: string[]
      postLogoutRedirectUris: string[]
      backchannelLogoutUri: string | null
      backchannelLogoutSessionRequired: boolean | null
      tokenEndpointAuthMethod: string | null
      applicationType: string | null
      jwks: string | null
      jwksUri: string | null
      grantTypes: string[]
      responseTypes: string[]
      requirePKCE: boolean | null
      dpopBoundAccessTokens: boolean | null
      referenceId: string | null
      metadata: Prisma.JsonValue | null
    }, ExtArgs["result"]["oauthClient"]>
    composites: {}
  }

  type oauthClientGetPayload<S extends boolean | null | undefined | oauthClientDefaultArgs> = $Result.GetResult<Prisma.$oauthClientPayload, S>

  type oauthClientCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<oauthClientFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: OauthClientCountAggregateInputType | true
    }

  export interface oauthClientDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['oauthClient'], meta: { name: 'oauthClient' } }
    /**
     * Find zero or one OauthClient that matches the filter.
     * @param {oauthClientFindUniqueArgs} args - Arguments to find a OauthClient
     * @example
     * // Get one OauthClient
     * const oauthClient = await prisma.oauthClient.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends oauthClientFindUniqueArgs>(args: SelectSubset<T, oauthClientFindUniqueArgs<ExtArgs>>): Prisma__oauthClientClient<$Result.GetResult<Prisma.$oauthClientPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one OauthClient that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {oauthClientFindUniqueOrThrowArgs} args - Arguments to find a OauthClient
     * @example
     * // Get one OauthClient
     * const oauthClient = await prisma.oauthClient.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends oauthClientFindUniqueOrThrowArgs>(args: SelectSubset<T, oauthClientFindUniqueOrThrowArgs<ExtArgs>>): Prisma__oauthClientClient<$Result.GetResult<Prisma.$oauthClientPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first OauthClient that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {oauthClientFindFirstArgs} args - Arguments to find a OauthClient
     * @example
     * // Get one OauthClient
     * const oauthClient = await prisma.oauthClient.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends oauthClientFindFirstArgs>(args?: SelectSubset<T, oauthClientFindFirstArgs<ExtArgs>>): Prisma__oauthClientClient<$Result.GetResult<Prisma.$oauthClientPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first OauthClient that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {oauthClientFindFirstOrThrowArgs} args - Arguments to find a OauthClient
     * @example
     * // Get one OauthClient
     * const oauthClient = await prisma.oauthClient.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends oauthClientFindFirstOrThrowArgs>(args?: SelectSubset<T, oauthClientFindFirstOrThrowArgs<ExtArgs>>): Prisma__oauthClientClient<$Result.GetResult<Prisma.$oauthClientPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more OauthClients that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {oauthClientFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all OauthClients
     * const oauthClients = await prisma.oauthClient.findMany()
     * 
     * // Get first 10 OauthClients
     * const oauthClients = await prisma.oauthClient.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const oauthClientWithIdOnly = await prisma.oauthClient.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends oauthClientFindManyArgs>(args?: SelectSubset<T, oauthClientFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$oauthClientPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a OauthClient.
     * @param {oauthClientCreateArgs} args - Arguments to create a OauthClient.
     * @example
     * // Create one OauthClient
     * const OauthClient = await prisma.oauthClient.create({
     *   data: {
     *     // ... data to create a OauthClient
     *   }
     * })
     * 
     */
    create<T extends oauthClientCreateArgs>(args: SelectSubset<T, oauthClientCreateArgs<ExtArgs>>): Prisma__oauthClientClient<$Result.GetResult<Prisma.$oauthClientPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many OauthClients.
     * @param {oauthClientCreateManyArgs} args - Arguments to create many OauthClients.
     * @example
     * // Create many OauthClients
     * const oauthClient = await prisma.oauthClient.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends oauthClientCreateManyArgs>(args?: SelectSubset<T, oauthClientCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many OauthClients and returns the data saved in the database.
     * @param {oauthClientCreateManyAndReturnArgs} args - Arguments to create many OauthClients.
     * @example
     * // Create many OauthClients
     * const oauthClient = await prisma.oauthClient.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many OauthClients and only return the `id`
     * const oauthClientWithIdOnly = await prisma.oauthClient.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends oauthClientCreateManyAndReturnArgs>(args?: SelectSubset<T, oauthClientCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$oauthClientPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a OauthClient.
     * @param {oauthClientDeleteArgs} args - Arguments to delete one OauthClient.
     * @example
     * // Delete one OauthClient
     * const OauthClient = await prisma.oauthClient.delete({
     *   where: {
     *     // ... filter to delete one OauthClient
     *   }
     * })
     * 
     */
    delete<T extends oauthClientDeleteArgs>(args: SelectSubset<T, oauthClientDeleteArgs<ExtArgs>>): Prisma__oauthClientClient<$Result.GetResult<Prisma.$oauthClientPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one OauthClient.
     * @param {oauthClientUpdateArgs} args - Arguments to update one OauthClient.
     * @example
     * // Update one OauthClient
     * const oauthClient = await prisma.oauthClient.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends oauthClientUpdateArgs>(args: SelectSubset<T, oauthClientUpdateArgs<ExtArgs>>): Prisma__oauthClientClient<$Result.GetResult<Prisma.$oauthClientPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more OauthClients.
     * @param {oauthClientDeleteManyArgs} args - Arguments to filter OauthClients to delete.
     * @example
     * // Delete a few OauthClients
     * const { count } = await prisma.oauthClient.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends oauthClientDeleteManyArgs>(args?: SelectSubset<T, oauthClientDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more OauthClients.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {oauthClientUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many OauthClients
     * const oauthClient = await prisma.oauthClient.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends oauthClientUpdateManyArgs>(args: SelectSubset<T, oauthClientUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more OauthClients and returns the data updated in the database.
     * @param {oauthClientUpdateManyAndReturnArgs} args - Arguments to update many OauthClients.
     * @example
     * // Update many OauthClients
     * const oauthClient = await prisma.oauthClient.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more OauthClients and only return the `id`
     * const oauthClientWithIdOnly = await prisma.oauthClient.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends oauthClientUpdateManyAndReturnArgs>(args: SelectSubset<T, oauthClientUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$oauthClientPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one OauthClient.
     * @param {oauthClientUpsertArgs} args - Arguments to update or create a OauthClient.
     * @example
     * // Update or create a OauthClient
     * const oauthClient = await prisma.oauthClient.upsert({
     *   create: {
     *     // ... data to create a OauthClient
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the OauthClient we want to update
     *   }
     * })
     */
    upsert<T extends oauthClientUpsertArgs>(args: SelectSubset<T, oauthClientUpsertArgs<ExtArgs>>): Prisma__oauthClientClient<$Result.GetResult<Prisma.$oauthClientPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of OauthClients.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {oauthClientCountArgs} args - Arguments to filter OauthClients to count.
     * @example
     * // Count the number of OauthClients
     * const count = await prisma.oauthClient.count({
     *   where: {
     *     // ... the filter for the OauthClients we want to count
     *   }
     * })
    **/
    count<T extends oauthClientCountArgs>(
      args?: Subset<T, oauthClientCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], OauthClientCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a OauthClient.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {OauthClientAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends OauthClientAggregateArgs>(args: Subset<T, OauthClientAggregateArgs>): Prisma.PrismaPromise<GetOauthClientAggregateType<T>>

    /**
     * Group by OauthClient.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {oauthClientGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends oauthClientGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: oauthClientGroupByArgs['orderBy'] }
        : { orderBy?: oauthClientGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, oauthClientGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetOauthClientGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the oauthClient model
   */
  readonly fields: oauthClientFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for oauthClient.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__oauthClientClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the oauthClient model
   */
  interface oauthClientFieldRefs {
    readonly id: FieldRef<"oauthClient", 'String'>
    readonly clientId: FieldRef<"oauthClient", 'String'>
    readonly clientSecret: FieldRef<"oauthClient", 'String'>
    readonly clientDiscoveryId: FieldRef<"oauthClient", 'String'>
    readonly disabled: FieldRef<"oauthClient", 'Boolean'>
    readonly skipConsent: FieldRef<"oauthClient", 'Boolean'>
    readonly enableEndSession: FieldRef<"oauthClient", 'Boolean'>
    readonly subjectType: FieldRef<"oauthClient", 'String'>
    readonly scopes: FieldRef<"oauthClient", 'String[]'>
    readonly clientCredentialsScopes: FieldRef<"oauthClient", 'String[]'>
    readonly userId: FieldRef<"oauthClient", 'String'>
    readonly createdAt: FieldRef<"oauthClient", 'DateTime'>
    readonly updatedAt: FieldRef<"oauthClient", 'DateTime'>
    readonly name: FieldRef<"oauthClient", 'String'>
    readonly uri: FieldRef<"oauthClient", 'String'>
    readonly icon: FieldRef<"oauthClient", 'String'>
    readonly contacts: FieldRef<"oauthClient", 'String[]'>
    readonly tos: FieldRef<"oauthClient", 'String'>
    readonly policy: FieldRef<"oauthClient", 'String'>
    readonly softwareId: FieldRef<"oauthClient", 'String'>
    readonly softwareVersion: FieldRef<"oauthClient", 'String'>
    readonly softwareStatement: FieldRef<"oauthClient", 'String'>
    readonly redirectUris: FieldRef<"oauthClient", 'String[]'>
    readonly postLogoutRedirectUris: FieldRef<"oauthClient", 'String[]'>
    readonly backchannelLogoutUri: FieldRef<"oauthClient", 'String'>
    readonly backchannelLogoutSessionRequired: FieldRef<"oauthClient", 'Boolean'>
    readonly tokenEndpointAuthMethod: FieldRef<"oauthClient", 'String'>
    readonly applicationType: FieldRef<"oauthClient", 'String'>
    readonly jwks: FieldRef<"oauthClient", 'String'>
    readonly jwksUri: FieldRef<"oauthClient", 'String'>
    readonly grantTypes: FieldRef<"oauthClient", 'String[]'>
    readonly responseTypes: FieldRef<"oauthClient", 'String[]'>
    readonly requirePKCE: FieldRef<"oauthClient", 'Boolean'>
    readonly dpopBoundAccessTokens: FieldRef<"oauthClient", 'Boolean'>
    readonly referenceId: FieldRef<"oauthClient", 'String'>
    readonly metadata: FieldRef<"oauthClient", 'Json'>
  }
    

  // Custom InputTypes
  /**
   * oauthClient findUnique
   */
  export type oauthClientFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthClient
     */
    select?: oauthClientSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthClient
     */
    omit?: oauthClientOmit<ExtArgs> | null
    /**
     * Filter, which oauthClient to fetch.
     */
    where: oauthClientWhereUniqueInput
  }

  /**
   * oauthClient findUniqueOrThrow
   */
  export type oauthClientFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthClient
     */
    select?: oauthClientSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthClient
     */
    omit?: oauthClientOmit<ExtArgs> | null
    /**
     * Filter, which oauthClient to fetch.
     */
    where: oauthClientWhereUniqueInput
  }

  /**
   * oauthClient findFirst
   */
  export type oauthClientFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthClient
     */
    select?: oauthClientSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthClient
     */
    omit?: oauthClientOmit<ExtArgs> | null
    /**
     * Filter, which oauthClient to fetch.
     */
    where?: oauthClientWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of oauthClients to fetch.
     */
    orderBy?: oauthClientOrderByWithRelationInput | oauthClientOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for oauthClients.
     */
    cursor?: oauthClientWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` oauthClients from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` oauthClients.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of oauthClients.
     */
    distinct?: OauthClientScalarFieldEnum | OauthClientScalarFieldEnum[]
  }

  /**
   * oauthClient findFirstOrThrow
   */
  export type oauthClientFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthClient
     */
    select?: oauthClientSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthClient
     */
    omit?: oauthClientOmit<ExtArgs> | null
    /**
     * Filter, which oauthClient to fetch.
     */
    where?: oauthClientWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of oauthClients to fetch.
     */
    orderBy?: oauthClientOrderByWithRelationInput | oauthClientOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for oauthClients.
     */
    cursor?: oauthClientWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` oauthClients from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` oauthClients.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of oauthClients.
     */
    distinct?: OauthClientScalarFieldEnum | OauthClientScalarFieldEnum[]
  }

  /**
   * oauthClient findMany
   */
  export type oauthClientFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthClient
     */
    select?: oauthClientSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthClient
     */
    omit?: oauthClientOmit<ExtArgs> | null
    /**
     * Filter, which oauthClients to fetch.
     */
    where?: oauthClientWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of oauthClients to fetch.
     */
    orderBy?: oauthClientOrderByWithRelationInput | oauthClientOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing oauthClients.
     */
    cursor?: oauthClientWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` oauthClients from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` oauthClients.
     */
    skip?: number
    distinct?: OauthClientScalarFieldEnum | OauthClientScalarFieldEnum[]
  }

  /**
   * oauthClient create
   */
  export type oauthClientCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthClient
     */
    select?: oauthClientSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthClient
     */
    omit?: oauthClientOmit<ExtArgs> | null
    /**
     * The data needed to create a oauthClient.
     */
    data: XOR<oauthClientCreateInput, oauthClientUncheckedCreateInput>
  }

  /**
   * oauthClient createMany
   */
  export type oauthClientCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many oauthClients.
     */
    data: oauthClientCreateManyInput | oauthClientCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * oauthClient createManyAndReturn
   */
  export type oauthClientCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthClient
     */
    select?: oauthClientSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the oauthClient
     */
    omit?: oauthClientOmit<ExtArgs> | null
    /**
     * The data used to create many oauthClients.
     */
    data: oauthClientCreateManyInput | oauthClientCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * oauthClient update
   */
  export type oauthClientUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthClient
     */
    select?: oauthClientSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthClient
     */
    omit?: oauthClientOmit<ExtArgs> | null
    /**
     * The data needed to update a oauthClient.
     */
    data: XOR<oauthClientUpdateInput, oauthClientUncheckedUpdateInput>
    /**
     * Choose, which oauthClient to update.
     */
    where: oauthClientWhereUniqueInput
  }

  /**
   * oauthClient updateMany
   */
  export type oauthClientUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update oauthClients.
     */
    data: XOR<oauthClientUpdateManyMutationInput, oauthClientUncheckedUpdateManyInput>
    /**
     * Filter which oauthClients to update
     */
    where?: oauthClientWhereInput
    /**
     * Limit how many oauthClients to update.
     */
    limit?: number
  }

  /**
   * oauthClient updateManyAndReturn
   */
  export type oauthClientUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthClient
     */
    select?: oauthClientSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the oauthClient
     */
    omit?: oauthClientOmit<ExtArgs> | null
    /**
     * The data used to update oauthClients.
     */
    data: XOR<oauthClientUpdateManyMutationInput, oauthClientUncheckedUpdateManyInput>
    /**
     * Filter which oauthClients to update
     */
    where?: oauthClientWhereInput
    /**
     * Limit how many oauthClients to update.
     */
    limit?: number
  }

  /**
   * oauthClient upsert
   */
  export type oauthClientUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthClient
     */
    select?: oauthClientSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthClient
     */
    omit?: oauthClientOmit<ExtArgs> | null
    /**
     * The filter to search for the oauthClient to update in case it exists.
     */
    where: oauthClientWhereUniqueInput
    /**
     * In case the oauthClient found by the `where` argument doesn't exist, create a new oauthClient with this data.
     */
    create: XOR<oauthClientCreateInput, oauthClientUncheckedCreateInput>
    /**
     * In case the oauthClient was found with the provided `where` argument, update it with this data.
     */
    update: XOR<oauthClientUpdateInput, oauthClientUncheckedUpdateInput>
  }

  /**
   * oauthClient delete
   */
  export type oauthClientDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthClient
     */
    select?: oauthClientSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthClient
     */
    omit?: oauthClientOmit<ExtArgs> | null
    /**
     * Filter which oauthClient to delete.
     */
    where: oauthClientWhereUniqueInput
  }

  /**
   * oauthClient deleteMany
   */
  export type oauthClientDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which oauthClients to delete
     */
    where?: oauthClientWhereInput
    /**
     * Limit how many oauthClients to delete.
     */
    limit?: number
  }

  /**
   * oauthClient without action
   */
  export type oauthClientDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthClient
     */
    select?: oauthClientSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthClient
     */
    omit?: oauthClientOmit<ExtArgs> | null
  }


  /**
   * Model oauthResource
   */

  export type AggregateOauthResource = {
    _count: OauthResourceCountAggregateOutputType | null
    _avg: OauthResourceAvgAggregateOutputType | null
    _sum: OauthResourceSumAggregateOutputType | null
    _min: OauthResourceMinAggregateOutputType | null
    _max: OauthResourceMaxAggregateOutputType | null
  }

  export type OauthResourceAvgAggregateOutputType = {
    accessTokenTtl: number | null
    refreshTokenTtl: number | null
    policyVersion: number | null
  }

  export type OauthResourceSumAggregateOutputType = {
    accessTokenTtl: number | null
    refreshTokenTtl: number | null
    policyVersion: number | null
  }

  export type OauthResourceMinAggregateOutputType = {
    id: string | null
    identifier: string | null
    name: string | null
    accessTokenTtl: number | null
    refreshTokenTtl: number | null
    signingAlgorithm: string | null
    signingKeyId: string | null
    dpopBoundAccessTokensRequired: boolean | null
    disabled: boolean | null
    policyVersion: number | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type OauthResourceMaxAggregateOutputType = {
    id: string | null
    identifier: string | null
    name: string | null
    accessTokenTtl: number | null
    refreshTokenTtl: number | null
    signingAlgorithm: string | null
    signingKeyId: string | null
    dpopBoundAccessTokensRequired: boolean | null
    disabled: boolean | null
    policyVersion: number | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type OauthResourceCountAggregateOutputType = {
    id: number
    identifier: number
    name: number
    accessTokenTtl: number
    refreshTokenTtl: number
    signingAlgorithm: number
    signingKeyId: number
    allowedScopes: number
    customClaims: number
    dpopBoundAccessTokensRequired: number
    disabled: number
    policyVersion: number
    metadata: number
    createdAt: number
    updatedAt: number
    _all: number
  }


  export type OauthResourceAvgAggregateInputType = {
    accessTokenTtl?: true
    refreshTokenTtl?: true
    policyVersion?: true
  }

  export type OauthResourceSumAggregateInputType = {
    accessTokenTtl?: true
    refreshTokenTtl?: true
    policyVersion?: true
  }

  export type OauthResourceMinAggregateInputType = {
    id?: true
    identifier?: true
    name?: true
    accessTokenTtl?: true
    refreshTokenTtl?: true
    signingAlgorithm?: true
    signingKeyId?: true
    dpopBoundAccessTokensRequired?: true
    disabled?: true
    policyVersion?: true
    createdAt?: true
    updatedAt?: true
  }

  export type OauthResourceMaxAggregateInputType = {
    id?: true
    identifier?: true
    name?: true
    accessTokenTtl?: true
    refreshTokenTtl?: true
    signingAlgorithm?: true
    signingKeyId?: true
    dpopBoundAccessTokensRequired?: true
    disabled?: true
    policyVersion?: true
    createdAt?: true
    updatedAt?: true
  }

  export type OauthResourceCountAggregateInputType = {
    id?: true
    identifier?: true
    name?: true
    accessTokenTtl?: true
    refreshTokenTtl?: true
    signingAlgorithm?: true
    signingKeyId?: true
    allowedScopes?: true
    customClaims?: true
    dpopBoundAccessTokensRequired?: true
    disabled?: true
    policyVersion?: true
    metadata?: true
    createdAt?: true
    updatedAt?: true
    _all?: true
  }

  export type OauthResourceAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which oauthResource to aggregate.
     */
    where?: oauthResourceWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of oauthResources to fetch.
     */
    orderBy?: oauthResourceOrderByWithRelationInput | oauthResourceOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: oauthResourceWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` oauthResources from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` oauthResources.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned oauthResources
    **/
    _count?: true | OauthResourceCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to average
    **/
    _avg?: OauthResourceAvgAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to sum
    **/
    _sum?: OauthResourceSumAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: OauthResourceMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: OauthResourceMaxAggregateInputType
  }

  export type GetOauthResourceAggregateType<T extends OauthResourceAggregateArgs> = {
        [P in keyof T & keyof AggregateOauthResource]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateOauthResource[P]>
      : GetScalarType<T[P], AggregateOauthResource[P]>
  }




  export type oauthResourceGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: oauthResourceWhereInput
    orderBy?: oauthResourceOrderByWithAggregationInput | oauthResourceOrderByWithAggregationInput[]
    by: OauthResourceScalarFieldEnum[] | OauthResourceScalarFieldEnum
    having?: oauthResourceScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: OauthResourceCountAggregateInputType | true
    _avg?: OauthResourceAvgAggregateInputType
    _sum?: OauthResourceSumAggregateInputType
    _min?: OauthResourceMinAggregateInputType
    _max?: OauthResourceMaxAggregateInputType
  }

  export type OauthResourceGroupByOutputType = {
    id: string
    identifier: string
    name: string
    accessTokenTtl: number | null
    refreshTokenTtl: number | null
    signingAlgorithm: string | null
    signingKeyId: string | null
    allowedScopes: string[]
    customClaims: JsonValue | null
    dpopBoundAccessTokensRequired: boolean | null
    disabled: boolean | null
    policyVersion: number | null
    metadata: JsonValue | null
    createdAt: Date
    updatedAt: Date
    _count: OauthResourceCountAggregateOutputType | null
    _avg: OauthResourceAvgAggregateOutputType | null
    _sum: OauthResourceSumAggregateOutputType | null
    _min: OauthResourceMinAggregateOutputType | null
    _max: OauthResourceMaxAggregateOutputType | null
  }

  type GetOauthResourceGroupByPayload<T extends oauthResourceGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<OauthResourceGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof OauthResourceGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], OauthResourceGroupByOutputType[P]>
            : GetScalarType<T[P], OauthResourceGroupByOutputType[P]>
        }
      >
    >


  export type oauthResourceSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    identifier?: boolean
    name?: boolean
    accessTokenTtl?: boolean
    refreshTokenTtl?: boolean
    signingAlgorithm?: boolean
    signingKeyId?: boolean
    allowedScopes?: boolean
    customClaims?: boolean
    dpopBoundAccessTokensRequired?: boolean
    disabled?: boolean
    policyVersion?: boolean
    metadata?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }, ExtArgs["result"]["oauthResource"]>

  export type oauthResourceSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    identifier?: boolean
    name?: boolean
    accessTokenTtl?: boolean
    refreshTokenTtl?: boolean
    signingAlgorithm?: boolean
    signingKeyId?: boolean
    allowedScopes?: boolean
    customClaims?: boolean
    dpopBoundAccessTokensRequired?: boolean
    disabled?: boolean
    policyVersion?: boolean
    metadata?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }, ExtArgs["result"]["oauthResource"]>

  export type oauthResourceSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    identifier?: boolean
    name?: boolean
    accessTokenTtl?: boolean
    refreshTokenTtl?: boolean
    signingAlgorithm?: boolean
    signingKeyId?: boolean
    allowedScopes?: boolean
    customClaims?: boolean
    dpopBoundAccessTokensRequired?: boolean
    disabled?: boolean
    policyVersion?: boolean
    metadata?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }, ExtArgs["result"]["oauthResource"]>

  export type oauthResourceSelectScalar = {
    id?: boolean
    identifier?: boolean
    name?: boolean
    accessTokenTtl?: boolean
    refreshTokenTtl?: boolean
    signingAlgorithm?: boolean
    signingKeyId?: boolean
    allowedScopes?: boolean
    customClaims?: boolean
    dpopBoundAccessTokensRequired?: boolean
    disabled?: boolean
    policyVersion?: boolean
    metadata?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }

  export type oauthResourceOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "identifier" | "name" | "accessTokenTtl" | "refreshTokenTtl" | "signingAlgorithm" | "signingKeyId" | "allowedScopes" | "customClaims" | "dpopBoundAccessTokensRequired" | "disabled" | "policyVersion" | "metadata" | "createdAt" | "updatedAt", ExtArgs["result"]["oauthResource"]>

  export type $oauthResourcePayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "oauthResource"
    objects: {}
    scalars: $Extensions.GetPayloadResult<{
      id: string
      identifier: string
      name: string
      accessTokenTtl: number | null
      refreshTokenTtl: number | null
      signingAlgorithm: string | null
      signingKeyId: string | null
      allowedScopes: string[]
      customClaims: Prisma.JsonValue | null
      dpopBoundAccessTokensRequired: boolean | null
      disabled: boolean | null
      policyVersion: number | null
      metadata: Prisma.JsonValue | null
      createdAt: Date
      updatedAt: Date
    }, ExtArgs["result"]["oauthResource"]>
    composites: {}
  }

  type oauthResourceGetPayload<S extends boolean | null | undefined | oauthResourceDefaultArgs> = $Result.GetResult<Prisma.$oauthResourcePayload, S>

  type oauthResourceCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<oauthResourceFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: OauthResourceCountAggregateInputType | true
    }

  export interface oauthResourceDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['oauthResource'], meta: { name: 'oauthResource' } }
    /**
     * Find zero or one OauthResource that matches the filter.
     * @param {oauthResourceFindUniqueArgs} args - Arguments to find a OauthResource
     * @example
     * // Get one OauthResource
     * const oauthResource = await prisma.oauthResource.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends oauthResourceFindUniqueArgs>(args: SelectSubset<T, oauthResourceFindUniqueArgs<ExtArgs>>): Prisma__oauthResourceClient<$Result.GetResult<Prisma.$oauthResourcePayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one OauthResource that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {oauthResourceFindUniqueOrThrowArgs} args - Arguments to find a OauthResource
     * @example
     * // Get one OauthResource
     * const oauthResource = await prisma.oauthResource.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends oauthResourceFindUniqueOrThrowArgs>(args: SelectSubset<T, oauthResourceFindUniqueOrThrowArgs<ExtArgs>>): Prisma__oauthResourceClient<$Result.GetResult<Prisma.$oauthResourcePayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first OauthResource that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {oauthResourceFindFirstArgs} args - Arguments to find a OauthResource
     * @example
     * // Get one OauthResource
     * const oauthResource = await prisma.oauthResource.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends oauthResourceFindFirstArgs>(args?: SelectSubset<T, oauthResourceFindFirstArgs<ExtArgs>>): Prisma__oauthResourceClient<$Result.GetResult<Prisma.$oauthResourcePayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first OauthResource that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {oauthResourceFindFirstOrThrowArgs} args - Arguments to find a OauthResource
     * @example
     * // Get one OauthResource
     * const oauthResource = await prisma.oauthResource.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends oauthResourceFindFirstOrThrowArgs>(args?: SelectSubset<T, oauthResourceFindFirstOrThrowArgs<ExtArgs>>): Prisma__oauthResourceClient<$Result.GetResult<Prisma.$oauthResourcePayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more OauthResources that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {oauthResourceFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all OauthResources
     * const oauthResources = await prisma.oauthResource.findMany()
     * 
     * // Get first 10 OauthResources
     * const oauthResources = await prisma.oauthResource.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const oauthResourceWithIdOnly = await prisma.oauthResource.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends oauthResourceFindManyArgs>(args?: SelectSubset<T, oauthResourceFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$oauthResourcePayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a OauthResource.
     * @param {oauthResourceCreateArgs} args - Arguments to create a OauthResource.
     * @example
     * // Create one OauthResource
     * const OauthResource = await prisma.oauthResource.create({
     *   data: {
     *     // ... data to create a OauthResource
     *   }
     * })
     * 
     */
    create<T extends oauthResourceCreateArgs>(args: SelectSubset<T, oauthResourceCreateArgs<ExtArgs>>): Prisma__oauthResourceClient<$Result.GetResult<Prisma.$oauthResourcePayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many OauthResources.
     * @param {oauthResourceCreateManyArgs} args - Arguments to create many OauthResources.
     * @example
     * // Create many OauthResources
     * const oauthResource = await prisma.oauthResource.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends oauthResourceCreateManyArgs>(args?: SelectSubset<T, oauthResourceCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many OauthResources and returns the data saved in the database.
     * @param {oauthResourceCreateManyAndReturnArgs} args - Arguments to create many OauthResources.
     * @example
     * // Create many OauthResources
     * const oauthResource = await prisma.oauthResource.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many OauthResources and only return the `id`
     * const oauthResourceWithIdOnly = await prisma.oauthResource.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends oauthResourceCreateManyAndReturnArgs>(args?: SelectSubset<T, oauthResourceCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$oauthResourcePayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a OauthResource.
     * @param {oauthResourceDeleteArgs} args - Arguments to delete one OauthResource.
     * @example
     * // Delete one OauthResource
     * const OauthResource = await prisma.oauthResource.delete({
     *   where: {
     *     // ... filter to delete one OauthResource
     *   }
     * })
     * 
     */
    delete<T extends oauthResourceDeleteArgs>(args: SelectSubset<T, oauthResourceDeleteArgs<ExtArgs>>): Prisma__oauthResourceClient<$Result.GetResult<Prisma.$oauthResourcePayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one OauthResource.
     * @param {oauthResourceUpdateArgs} args - Arguments to update one OauthResource.
     * @example
     * // Update one OauthResource
     * const oauthResource = await prisma.oauthResource.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends oauthResourceUpdateArgs>(args: SelectSubset<T, oauthResourceUpdateArgs<ExtArgs>>): Prisma__oauthResourceClient<$Result.GetResult<Prisma.$oauthResourcePayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more OauthResources.
     * @param {oauthResourceDeleteManyArgs} args - Arguments to filter OauthResources to delete.
     * @example
     * // Delete a few OauthResources
     * const { count } = await prisma.oauthResource.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends oauthResourceDeleteManyArgs>(args?: SelectSubset<T, oauthResourceDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more OauthResources.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {oauthResourceUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many OauthResources
     * const oauthResource = await prisma.oauthResource.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends oauthResourceUpdateManyArgs>(args: SelectSubset<T, oauthResourceUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more OauthResources and returns the data updated in the database.
     * @param {oauthResourceUpdateManyAndReturnArgs} args - Arguments to update many OauthResources.
     * @example
     * // Update many OauthResources
     * const oauthResource = await prisma.oauthResource.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more OauthResources and only return the `id`
     * const oauthResourceWithIdOnly = await prisma.oauthResource.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends oauthResourceUpdateManyAndReturnArgs>(args: SelectSubset<T, oauthResourceUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$oauthResourcePayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one OauthResource.
     * @param {oauthResourceUpsertArgs} args - Arguments to update or create a OauthResource.
     * @example
     * // Update or create a OauthResource
     * const oauthResource = await prisma.oauthResource.upsert({
     *   create: {
     *     // ... data to create a OauthResource
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the OauthResource we want to update
     *   }
     * })
     */
    upsert<T extends oauthResourceUpsertArgs>(args: SelectSubset<T, oauthResourceUpsertArgs<ExtArgs>>): Prisma__oauthResourceClient<$Result.GetResult<Prisma.$oauthResourcePayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of OauthResources.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {oauthResourceCountArgs} args - Arguments to filter OauthResources to count.
     * @example
     * // Count the number of OauthResources
     * const count = await prisma.oauthResource.count({
     *   where: {
     *     // ... the filter for the OauthResources we want to count
     *   }
     * })
    **/
    count<T extends oauthResourceCountArgs>(
      args?: Subset<T, oauthResourceCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], OauthResourceCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a OauthResource.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {OauthResourceAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends OauthResourceAggregateArgs>(args: Subset<T, OauthResourceAggregateArgs>): Prisma.PrismaPromise<GetOauthResourceAggregateType<T>>

    /**
     * Group by OauthResource.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {oauthResourceGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends oauthResourceGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: oauthResourceGroupByArgs['orderBy'] }
        : { orderBy?: oauthResourceGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, oauthResourceGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetOauthResourceGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the oauthResource model
   */
  readonly fields: oauthResourceFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for oauthResource.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__oauthResourceClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the oauthResource model
   */
  interface oauthResourceFieldRefs {
    readonly id: FieldRef<"oauthResource", 'String'>
    readonly identifier: FieldRef<"oauthResource", 'String'>
    readonly name: FieldRef<"oauthResource", 'String'>
    readonly accessTokenTtl: FieldRef<"oauthResource", 'Int'>
    readonly refreshTokenTtl: FieldRef<"oauthResource", 'Int'>
    readonly signingAlgorithm: FieldRef<"oauthResource", 'String'>
    readonly signingKeyId: FieldRef<"oauthResource", 'String'>
    readonly allowedScopes: FieldRef<"oauthResource", 'String[]'>
    readonly customClaims: FieldRef<"oauthResource", 'Json'>
    readonly dpopBoundAccessTokensRequired: FieldRef<"oauthResource", 'Boolean'>
    readonly disabled: FieldRef<"oauthResource", 'Boolean'>
    readonly policyVersion: FieldRef<"oauthResource", 'Int'>
    readonly metadata: FieldRef<"oauthResource", 'Json'>
    readonly createdAt: FieldRef<"oauthResource", 'DateTime'>
    readonly updatedAt: FieldRef<"oauthResource", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * oauthResource findUnique
   */
  export type oauthResourceFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthResource
     */
    select?: oauthResourceSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthResource
     */
    omit?: oauthResourceOmit<ExtArgs> | null
    /**
     * Filter, which oauthResource to fetch.
     */
    where: oauthResourceWhereUniqueInput
  }

  /**
   * oauthResource findUniqueOrThrow
   */
  export type oauthResourceFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthResource
     */
    select?: oauthResourceSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthResource
     */
    omit?: oauthResourceOmit<ExtArgs> | null
    /**
     * Filter, which oauthResource to fetch.
     */
    where: oauthResourceWhereUniqueInput
  }

  /**
   * oauthResource findFirst
   */
  export type oauthResourceFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthResource
     */
    select?: oauthResourceSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthResource
     */
    omit?: oauthResourceOmit<ExtArgs> | null
    /**
     * Filter, which oauthResource to fetch.
     */
    where?: oauthResourceWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of oauthResources to fetch.
     */
    orderBy?: oauthResourceOrderByWithRelationInput | oauthResourceOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for oauthResources.
     */
    cursor?: oauthResourceWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` oauthResources from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` oauthResources.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of oauthResources.
     */
    distinct?: OauthResourceScalarFieldEnum | OauthResourceScalarFieldEnum[]
  }

  /**
   * oauthResource findFirstOrThrow
   */
  export type oauthResourceFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthResource
     */
    select?: oauthResourceSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthResource
     */
    omit?: oauthResourceOmit<ExtArgs> | null
    /**
     * Filter, which oauthResource to fetch.
     */
    where?: oauthResourceWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of oauthResources to fetch.
     */
    orderBy?: oauthResourceOrderByWithRelationInput | oauthResourceOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for oauthResources.
     */
    cursor?: oauthResourceWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` oauthResources from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` oauthResources.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of oauthResources.
     */
    distinct?: OauthResourceScalarFieldEnum | OauthResourceScalarFieldEnum[]
  }

  /**
   * oauthResource findMany
   */
  export type oauthResourceFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthResource
     */
    select?: oauthResourceSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthResource
     */
    omit?: oauthResourceOmit<ExtArgs> | null
    /**
     * Filter, which oauthResources to fetch.
     */
    where?: oauthResourceWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of oauthResources to fetch.
     */
    orderBy?: oauthResourceOrderByWithRelationInput | oauthResourceOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing oauthResources.
     */
    cursor?: oauthResourceWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` oauthResources from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` oauthResources.
     */
    skip?: number
    distinct?: OauthResourceScalarFieldEnum | OauthResourceScalarFieldEnum[]
  }

  /**
   * oauthResource create
   */
  export type oauthResourceCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthResource
     */
    select?: oauthResourceSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthResource
     */
    omit?: oauthResourceOmit<ExtArgs> | null
    /**
     * The data needed to create a oauthResource.
     */
    data: XOR<oauthResourceCreateInput, oauthResourceUncheckedCreateInput>
  }

  /**
   * oauthResource createMany
   */
  export type oauthResourceCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many oauthResources.
     */
    data: oauthResourceCreateManyInput | oauthResourceCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * oauthResource createManyAndReturn
   */
  export type oauthResourceCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthResource
     */
    select?: oauthResourceSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the oauthResource
     */
    omit?: oauthResourceOmit<ExtArgs> | null
    /**
     * The data used to create many oauthResources.
     */
    data: oauthResourceCreateManyInput | oauthResourceCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * oauthResource update
   */
  export type oauthResourceUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthResource
     */
    select?: oauthResourceSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthResource
     */
    omit?: oauthResourceOmit<ExtArgs> | null
    /**
     * The data needed to update a oauthResource.
     */
    data: XOR<oauthResourceUpdateInput, oauthResourceUncheckedUpdateInput>
    /**
     * Choose, which oauthResource to update.
     */
    where: oauthResourceWhereUniqueInput
  }

  /**
   * oauthResource updateMany
   */
  export type oauthResourceUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update oauthResources.
     */
    data: XOR<oauthResourceUpdateManyMutationInput, oauthResourceUncheckedUpdateManyInput>
    /**
     * Filter which oauthResources to update
     */
    where?: oauthResourceWhereInput
    /**
     * Limit how many oauthResources to update.
     */
    limit?: number
  }

  /**
   * oauthResource updateManyAndReturn
   */
  export type oauthResourceUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthResource
     */
    select?: oauthResourceSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the oauthResource
     */
    omit?: oauthResourceOmit<ExtArgs> | null
    /**
     * The data used to update oauthResources.
     */
    data: XOR<oauthResourceUpdateManyMutationInput, oauthResourceUncheckedUpdateManyInput>
    /**
     * Filter which oauthResources to update
     */
    where?: oauthResourceWhereInput
    /**
     * Limit how many oauthResources to update.
     */
    limit?: number
  }

  /**
   * oauthResource upsert
   */
  export type oauthResourceUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthResource
     */
    select?: oauthResourceSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthResource
     */
    omit?: oauthResourceOmit<ExtArgs> | null
    /**
     * The filter to search for the oauthResource to update in case it exists.
     */
    where: oauthResourceWhereUniqueInput
    /**
     * In case the oauthResource found by the `where` argument doesn't exist, create a new oauthResource with this data.
     */
    create: XOR<oauthResourceCreateInput, oauthResourceUncheckedCreateInput>
    /**
     * In case the oauthResource was found with the provided `where` argument, update it with this data.
     */
    update: XOR<oauthResourceUpdateInput, oauthResourceUncheckedUpdateInput>
  }

  /**
   * oauthResource delete
   */
  export type oauthResourceDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthResource
     */
    select?: oauthResourceSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthResource
     */
    omit?: oauthResourceOmit<ExtArgs> | null
    /**
     * Filter which oauthResource to delete.
     */
    where: oauthResourceWhereUniqueInput
  }

  /**
   * oauthResource deleteMany
   */
  export type oauthResourceDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which oauthResources to delete
     */
    where?: oauthResourceWhereInput
    /**
     * Limit how many oauthResources to delete.
     */
    limit?: number
  }

  /**
   * oauthResource without action
   */
  export type oauthResourceDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthResource
     */
    select?: oauthResourceSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthResource
     */
    omit?: oauthResourceOmit<ExtArgs> | null
  }


  /**
   * Model oauthClientResource
   */

  export type AggregateOauthClientResource = {
    _count: OauthClientResourceCountAggregateOutputType | null
    _min: OauthClientResourceMinAggregateOutputType | null
    _max: OauthClientResourceMaxAggregateOutputType | null
  }

  export type OauthClientResourceMinAggregateOutputType = {
    id: string | null
    clientId: string | null
    resourceId: string | null
    createdAt: Date | null
  }

  export type OauthClientResourceMaxAggregateOutputType = {
    id: string | null
    clientId: string | null
    resourceId: string | null
    createdAt: Date | null
  }

  export type OauthClientResourceCountAggregateOutputType = {
    id: number
    clientId: number
    resourceId: number
    metadata: number
    createdAt: number
    _all: number
  }


  export type OauthClientResourceMinAggregateInputType = {
    id?: true
    clientId?: true
    resourceId?: true
    createdAt?: true
  }

  export type OauthClientResourceMaxAggregateInputType = {
    id?: true
    clientId?: true
    resourceId?: true
    createdAt?: true
  }

  export type OauthClientResourceCountAggregateInputType = {
    id?: true
    clientId?: true
    resourceId?: true
    metadata?: true
    createdAt?: true
    _all?: true
  }

  export type OauthClientResourceAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which oauthClientResource to aggregate.
     */
    where?: oauthClientResourceWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of oauthClientResources to fetch.
     */
    orderBy?: oauthClientResourceOrderByWithRelationInput | oauthClientResourceOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: oauthClientResourceWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` oauthClientResources from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` oauthClientResources.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned oauthClientResources
    **/
    _count?: true | OauthClientResourceCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: OauthClientResourceMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: OauthClientResourceMaxAggregateInputType
  }

  export type GetOauthClientResourceAggregateType<T extends OauthClientResourceAggregateArgs> = {
        [P in keyof T & keyof AggregateOauthClientResource]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateOauthClientResource[P]>
      : GetScalarType<T[P], AggregateOauthClientResource[P]>
  }




  export type oauthClientResourceGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: oauthClientResourceWhereInput
    orderBy?: oauthClientResourceOrderByWithAggregationInput | oauthClientResourceOrderByWithAggregationInput[]
    by: OauthClientResourceScalarFieldEnum[] | OauthClientResourceScalarFieldEnum
    having?: oauthClientResourceScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: OauthClientResourceCountAggregateInputType | true
    _min?: OauthClientResourceMinAggregateInputType
    _max?: OauthClientResourceMaxAggregateInputType
  }

  export type OauthClientResourceGroupByOutputType = {
    id: string
    clientId: string
    resourceId: string
    metadata: JsonValue | null
    createdAt: Date
    _count: OauthClientResourceCountAggregateOutputType | null
    _min: OauthClientResourceMinAggregateOutputType | null
    _max: OauthClientResourceMaxAggregateOutputType | null
  }

  type GetOauthClientResourceGroupByPayload<T extends oauthClientResourceGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<OauthClientResourceGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof OauthClientResourceGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], OauthClientResourceGroupByOutputType[P]>
            : GetScalarType<T[P], OauthClientResourceGroupByOutputType[P]>
        }
      >
    >


  export type oauthClientResourceSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    clientId?: boolean
    resourceId?: boolean
    metadata?: boolean
    createdAt?: boolean
  }, ExtArgs["result"]["oauthClientResource"]>

  export type oauthClientResourceSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    clientId?: boolean
    resourceId?: boolean
    metadata?: boolean
    createdAt?: boolean
  }, ExtArgs["result"]["oauthClientResource"]>

  export type oauthClientResourceSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    clientId?: boolean
    resourceId?: boolean
    metadata?: boolean
    createdAt?: boolean
  }, ExtArgs["result"]["oauthClientResource"]>

  export type oauthClientResourceSelectScalar = {
    id?: boolean
    clientId?: boolean
    resourceId?: boolean
    metadata?: boolean
    createdAt?: boolean
  }

  export type oauthClientResourceOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "clientId" | "resourceId" | "metadata" | "createdAt", ExtArgs["result"]["oauthClientResource"]>

  export type $oauthClientResourcePayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "oauthClientResource"
    objects: {}
    scalars: $Extensions.GetPayloadResult<{
      id: string
      clientId: string
      resourceId: string
      metadata: Prisma.JsonValue | null
      createdAt: Date
    }, ExtArgs["result"]["oauthClientResource"]>
    composites: {}
  }

  type oauthClientResourceGetPayload<S extends boolean | null | undefined | oauthClientResourceDefaultArgs> = $Result.GetResult<Prisma.$oauthClientResourcePayload, S>

  type oauthClientResourceCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<oauthClientResourceFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: OauthClientResourceCountAggregateInputType | true
    }

  export interface oauthClientResourceDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['oauthClientResource'], meta: { name: 'oauthClientResource' } }
    /**
     * Find zero or one OauthClientResource that matches the filter.
     * @param {oauthClientResourceFindUniqueArgs} args - Arguments to find a OauthClientResource
     * @example
     * // Get one OauthClientResource
     * const oauthClientResource = await prisma.oauthClientResource.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends oauthClientResourceFindUniqueArgs>(args: SelectSubset<T, oauthClientResourceFindUniqueArgs<ExtArgs>>): Prisma__oauthClientResourceClient<$Result.GetResult<Prisma.$oauthClientResourcePayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one OauthClientResource that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {oauthClientResourceFindUniqueOrThrowArgs} args - Arguments to find a OauthClientResource
     * @example
     * // Get one OauthClientResource
     * const oauthClientResource = await prisma.oauthClientResource.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends oauthClientResourceFindUniqueOrThrowArgs>(args: SelectSubset<T, oauthClientResourceFindUniqueOrThrowArgs<ExtArgs>>): Prisma__oauthClientResourceClient<$Result.GetResult<Prisma.$oauthClientResourcePayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first OauthClientResource that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {oauthClientResourceFindFirstArgs} args - Arguments to find a OauthClientResource
     * @example
     * // Get one OauthClientResource
     * const oauthClientResource = await prisma.oauthClientResource.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends oauthClientResourceFindFirstArgs>(args?: SelectSubset<T, oauthClientResourceFindFirstArgs<ExtArgs>>): Prisma__oauthClientResourceClient<$Result.GetResult<Prisma.$oauthClientResourcePayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first OauthClientResource that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {oauthClientResourceFindFirstOrThrowArgs} args - Arguments to find a OauthClientResource
     * @example
     * // Get one OauthClientResource
     * const oauthClientResource = await prisma.oauthClientResource.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends oauthClientResourceFindFirstOrThrowArgs>(args?: SelectSubset<T, oauthClientResourceFindFirstOrThrowArgs<ExtArgs>>): Prisma__oauthClientResourceClient<$Result.GetResult<Prisma.$oauthClientResourcePayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more OauthClientResources that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {oauthClientResourceFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all OauthClientResources
     * const oauthClientResources = await prisma.oauthClientResource.findMany()
     * 
     * // Get first 10 OauthClientResources
     * const oauthClientResources = await prisma.oauthClientResource.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const oauthClientResourceWithIdOnly = await prisma.oauthClientResource.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends oauthClientResourceFindManyArgs>(args?: SelectSubset<T, oauthClientResourceFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$oauthClientResourcePayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a OauthClientResource.
     * @param {oauthClientResourceCreateArgs} args - Arguments to create a OauthClientResource.
     * @example
     * // Create one OauthClientResource
     * const OauthClientResource = await prisma.oauthClientResource.create({
     *   data: {
     *     // ... data to create a OauthClientResource
     *   }
     * })
     * 
     */
    create<T extends oauthClientResourceCreateArgs>(args: SelectSubset<T, oauthClientResourceCreateArgs<ExtArgs>>): Prisma__oauthClientResourceClient<$Result.GetResult<Prisma.$oauthClientResourcePayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many OauthClientResources.
     * @param {oauthClientResourceCreateManyArgs} args - Arguments to create many OauthClientResources.
     * @example
     * // Create many OauthClientResources
     * const oauthClientResource = await prisma.oauthClientResource.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends oauthClientResourceCreateManyArgs>(args?: SelectSubset<T, oauthClientResourceCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many OauthClientResources and returns the data saved in the database.
     * @param {oauthClientResourceCreateManyAndReturnArgs} args - Arguments to create many OauthClientResources.
     * @example
     * // Create many OauthClientResources
     * const oauthClientResource = await prisma.oauthClientResource.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many OauthClientResources and only return the `id`
     * const oauthClientResourceWithIdOnly = await prisma.oauthClientResource.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends oauthClientResourceCreateManyAndReturnArgs>(args?: SelectSubset<T, oauthClientResourceCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$oauthClientResourcePayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a OauthClientResource.
     * @param {oauthClientResourceDeleteArgs} args - Arguments to delete one OauthClientResource.
     * @example
     * // Delete one OauthClientResource
     * const OauthClientResource = await prisma.oauthClientResource.delete({
     *   where: {
     *     // ... filter to delete one OauthClientResource
     *   }
     * })
     * 
     */
    delete<T extends oauthClientResourceDeleteArgs>(args: SelectSubset<T, oauthClientResourceDeleteArgs<ExtArgs>>): Prisma__oauthClientResourceClient<$Result.GetResult<Prisma.$oauthClientResourcePayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one OauthClientResource.
     * @param {oauthClientResourceUpdateArgs} args - Arguments to update one OauthClientResource.
     * @example
     * // Update one OauthClientResource
     * const oauthClientResource = await prisma.oauthClientResource.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends oauthClientResourceUpdateArgs>(args: SelectSubset<T, oauthClientResourceUpdateArgs<ExtArgs>>): Prisma__oauthClientResourceClient<$Result.GetResult<Prisma.$oauthClientResourcePayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more OauthClientResources.
     * @param {oauthClientResourceDeleteManyArgs} args - Arguments to filter OauthClientResources to delete.
     * @example
     * // Delete a few OauthClientResources
     * const { count } = await prisma.oauthClientResource.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends oauthClientResourceDeleteManyArgs>(args?: SelectSubset<T, oauthClientResourceDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more OauthClientResources.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {oauthClientResourceUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many OauthClientResources
     * const oauthClientResource = await prisma.oauthClientResource.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends oauthClientResourceUpdateManyArgs>(args: SelectSubset<T, oauthClientResourceUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more OauthClientResources and returns the data updated in the database.
     * @param {oauthClientResourceUpdateManyAndReturnArgs} args - Arguments to update many OauthClientResources.
     * @example
     * // Update many OauthClientResources
     * const oauthClientResource = await prisma.oauthClientResource.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more OauthClientResources and only return the `id`
     * const oauthClientResourceWithIdOnly = await prisma.oauthClientResource.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends oauthClientResourceUpdateManyAndReturnArgs>(args: SelectSubset<T, oauthClientResourceUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$oauthClientResourcePayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one OauthClientResource.
     * @param {oauthClientResourceUpsertArgs} args - Arguments to update or create a OauthClientResource.
     * @example
     * // Update or create a OauthClientResource
     * const oauthClientResource = await prisma.oauthClientResource.upsert({
     *   create: {
     *     // ... data to create a OauthClientResource
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the OauthClientResource we want to update
     *   }
     * })
     */
    upsert<T extends oauthClientResourceUpsertArgs>(args: SelectSubset<T, oauthClientResourceUpsertArgs<ExtArgs>>): Prisma__oauthClientResourceClient<$Result.GetResult<Prisma.$oauthClientResourcePayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of OauthClientResources.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {oauthClientResourceCountArgs} args - Arguments to filter OauthClientResources to count.
     * @example
     * // Count the number of OauthClientResources
     * const count = await prisma.oauthClientResource.count({
     *   where: {
     *     // ... the filter for the OauthClientResources we want to count
     *   }
     * })
    **/
    count<T extends oauthClientResourceCountArgs>(
      args?: Subset<T, oauthClientResourceCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], OauthClientResourceCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a OauthClientResource.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {OauthClientResourceAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends OauthClientResourceAggregateArgs>(args: Subset<T, OauthClientResourceAggregateArgs>): Prisma.PrismaPromise<GetOauthClientResourceAggregateType<T>>

    /**
     * Group by OauthClientResource.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {oauthClientResourceGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends oauthClientResourceGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: oauthClientResourceGroupByArgs['orderBy'] }
        : { orderBy?: oauthClientResourceGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, oauthClientResourceGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetOauthClientResourceGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the oauthClientResource model
   */
  readonly fields: oauthClientResourceFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for oauthClientResource.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__oauthClientResourceClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the oauthClientResource model
   */
  interface oauthClientResourceFieldRefs {
    readonly id: FieldRef<"oauthClientResource", 'String'>
    readonly clientId: FieldRef<"oauthClientResource", 'String'>
    readonly resourceId: FieldRef<"oauthClientResource", 'String'>
    readonly metadata: FieldRef<"oauthClientResource", 'Json'>
    readonly createdAt: FieldRef<"oauthClientResource", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * oauthClientResource findUnique
   */
  export type oauthClientResourceFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthClientResource
     */
    select?: oauthClientResourceSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthClientResource
     */
    omit?: oauthClientResourceOmit<ExtArgs> | null
    /**
     * Filter, which oauthClientResource to fetch.
     */
    where: oauthClientResourceWhereUniqueInput
  }

  /**
   * oauthClientResource findUniqueOrThrow
   */
  export type oauthClientResourceFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthClientResource
     */
    select?: oauthClientResourceSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthClientResource
     */
    omit?: oauthClientResourceOmit<ExtArgs> | null
    /**
     * Filter, which oauthClientResource to fetch.
     */
    where: oauthClientResourceWhereUniqueInput
  }

  /**
   * oauthClientResource findFirst
   */
  export type oauthClientResourceFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthClientResource
     */
    select?: oauthClientResourceSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthClientResource
     */
    omit?: oauthClientResourceOmit<ExtArgs> | null
    /**
     * Filter, which oauthClientResource to fetch.
     */
    where?: oauthClientResourceWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of oauthClientResources to fetch.
     */
    orderBy?: oauthClientResourceOrderByWithRelationInput | oauthClientResourceOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for oauthClientResources.
     */
    cursor?: oauthClientResourceWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` oauthClientResources from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` oauthClientResources.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of oauthClientResources.
     */
    distinct?: OauthClientResourceScalarFieldEnum | OauthClientResourceScalarFieldEnum[]
  }

  /**
   * oauthClientResource findFirstOrThrow
   */
  export type oauthClientResourceFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthClientResource
     */
    select?: oauthClientResourceSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthClientResource
     */
    omit?: oauthClientResourceOmit<ExtArgs> | null
    /**
     * Filter, which oauthClientResource to fetch.
     */
    where?: oauthClientResourceWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of oauthClientResources to fetch.
     */
    orderBy?: oauthClientResourceOrderByWithRelationInput | oauthClientResourceOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for oauthClientResources.
     */
    cursor?: oauthClientResourceWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` oauthClientResources from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` oauthClientResources.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of oauthClientResources.
     */
    distinct?: OauthClientResourceScalarFieldEnum | OauthClientResourceScalarFieldEnum[]
  }

  /**
   * oauthClientResource findMany
   */
  export type oauthClientResourceFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthClientResource
     */
    select?: oauthClientResourceSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthClientResource
     */
    omit?: oauthClientResourceOmit<ExtArgs> | null
    /**
     * Filter, which oauthClientResources to fetch.
     */
    where?: oauthClientResourceWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of oauthClientResources to fetch.
     */
    orderBy?: oauthClientResourceOrderByWithRelationInput | oauthClientResourceOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing oauthClientResources.
     */
    cursor?: oauthClientResourceWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` oauthClientResources from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` oauthClientResources.
     */
    skip?: number
    distinct?: OauthClientResourceScalarFieldEnum | OauthClientResourceScalarFieldEnum[]
  }

  /**
   * oauthClientResource create
   */
  export type oauthClientResourceCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthClientResource
     */
    select?: oauthClientResourceSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthClientResource
     */
    omit?: oauthClientResourceOmit<ExtArgs> | null
    /**
     * The data needed to create a oauthClientResource.
     */
    data: XOR<oauthClientResourceCreateInput, oauthClientResourceUncheckedCreateInput>
  }

  /**
   * oauthClientResource createMany
   */
  export type oauthClientResourceCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many oauthClientResources.
     */
    data: oauthClientResourceCreateManyInput | oauthClientResourceCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * oauthClientResource createManyAndReturn
   */
  export type oauthClientResourceCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthClientResource
     */
    select?: oauthClientResourceSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the oauthClientResource
     */
    omit?: oauthClientResourceOmit<ExtArgs> | null
    /**
     * The data used to create many oauthClientResources.
     */
    data: oauthClientResourceCreateManyInput | oauthClientResourceCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * oauthClientResource update
   */
  export type oauthClientResourceUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthClientResource
     */
    select?: oauthClientResourceSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthClientResource
     */
    omit?: oauthClientResourceOmit<ExtArgs> | null
    /**
     * The data needed to update a oauthClientResource.
     */
    data: XOR<oauthClientResourceUpdateInput, oauthClientResourceUncheckedUpdateInput>
    /**
     * Choose, which oauthClientResource to update.
     */
    where: oauthClientResourceWhereUniqueInput
  }

  /**
   * oauthClientResource updateMany
   */
  export type oauthClientResourceUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update oauthClientResources.
     */
    data: XOR<oauthClientResourceUpdateManyMutationInput, oauthClientResourceUncheckedUpdateManyInput>
    /**
     * Filter which oauthClientResources to update
     */
    where?: oauthClientResourceWhereInput
    /**
     * Limit how many oauthClientResources to update.
     */
    limit?: number
  }

  /**
   * oauthClientResource updateManyAndReturn
   */
  export type oauthClientResourceUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthClientResource
     */
    select?: oauthClientResourceSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the oauthClientResource
     */
    omit?: oauthClientResourceOmit<ExtArgs> | null
    /**
     * The data used to update oauthClientResources.
     */
    data: XOR<oauthClientResourceUpdateManyMutationInput, oauthClientResourceUncheckedUpdateManyInput>
    /**
     * Filter which oauthClientResources to update
     */
    where?: oauthClientResourceWhereInput
    /**
     * Limit how many oauthClientResources to update.
     */
    limit?: number
  }

  /**
   * oauthClientResource upsert
   */
  export type oauthClientResourceUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthClientResource
     */
    select?: oauthClientResourceSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthClientResource
     */
    omit?: oauthClientResourceOmit<ExtArgs> | null
    /**
     * The filter to search for the oauthClientResource to update in case it exists.
     */
    where: oauthClientResourceWhereUniqueInput
    /**
     * In case the oauthClientResource found by the `where` argument doesn't exist, create a new oauthClientResource with this data.
     */
    create: XOR<oauthClientResourceCreateInput, oauthClientResourceUncheckedCreateInput>
    /**
     * In case the oauthClientResource was found with the provided `where` argument, update it with this data.
     */
    update: XOR<oauthClientResourceUpdateInput, oauthClientResourceUncheckedUpdateInput>
  }

  /**
   * oauthClientResource delete
   */
  export type oauthClientResourceDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthClientResource
     */
    select?: oauthClientResourceSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthClientResource
     */
    omit?: oauthClientResourceOmit<ExtArgs> | null
    /**
     * Filter which oauthClientResource to delete.
     */
    where: oauthClientResourceWhereUniqueInput
  }

  /**
   * oauthClientResource deleteMany
   */
  export type oauthClientResourceDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which oauthClientResources to delete
     */
    where?: oauthClientResourceWhereInput
    /**
     * Limit how many oauthClientResources to delete.
     */
    limit?: number
  }

  /**
   * oauthClientResource without action
   */
  export type oauthClientResourceDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthClientResource
     */
    select?: oauthClientResourceSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthClientResource
     */
    omit?: oauthClientResourceOmit<ExtArgs> | null
  }


  /**
   * Model oauthRefreshToken
   */

  export type AggregateOauthRefreshToken = {
    _count: OauthRefreshTokenCountAggregateOutputType | null
    _min: OauthRefreshTokenMinAggregateOutputType | null
    _max: OauthRefreshTokenMaxAggregateOutputType | null
  }

  export type OauthRefreshTokenMinAggregateOutputType = {
    id: string | null
    token: string | null
    clientId: string | null
    sessionId: string | null
    userId: string | null
    referenceId: string | null
    authorizationCodeId: string | null
    expiresAt: Date | null
    createdAt: Date | null
    revoked: Date | null
    rotatedAt: Date | null
    rotationReplayResponse: string | null
    rotationReplayExpiresAt: Date | null
    authTime: Date | null
  }

  export type OauthRefreshTokenMaxAggregateOutputType = {
    id: string | null
    token: string | null
    clientId: string | null
    sessionId: string | null
    userId: string | null
    referenceId: string | null
    authorizationCodeId: string | null
    expiresAt: Date | null
    createdAt: Date | null
    revoked: Date | null
    rotatedAt: Date | null
    rotationReplayResponse: string | null
    rotationReplayExpiresAt: Date | null
    authTime: Date | null
  }

  export type OauthRefreshTokenCountAggregateOutputType = {
    id: number
    token: number
    clientId: number
    sessionId: number
    userId: number
    referenceId: number
    authorizationCodeId: number
    resources: number
    requestedUserInfoClaims: number
    expiresAt: number
    createdAt: number
    revoked: number
    rotatedAt: number
    rotationReplayResponse: number
    rotationReplayExpiresAt: number
    authTime: number
    confirmation: number
    scopes: number
    _all: number
  }


  export type OauthRefreshTokenMinAggregateInputType = {
    id?: true
    token?: true
    clientId?: true
    sessionId?: true
    userId?: true
    referenceId?: true
    authorizationCodeId?: true
    expiresAt?: true
    createdAt?: true
    revoked?: true
    rotatedAt?: true
    rotationReplayResponse?: true
    rotationReplayExpiresAt?: true
    authTime?: true
  }

  export type OauthRefreshTokenMaxAggregateInputType = {
    id?: true
    token?: true
    clientId?: true
    sessionId?: true
    userId?: true
    referenceId?: true
    authorizationCodeId?: true
    expiresAt?: true
    createdAt?: true
    revoked?: true
    rotatedAt?: true
    rotationReplayResponse?: true
    rotationReplayExpiresAt?: true
    authTime?: true
  }

  export type OauthRefreshTokenCountAggregateInputType = {
    id?: true
    token?: true
    clientId?: true
    sessionId?: true
    userId?: true
    referenceId?: true
    authorizationCodeId?: true
    resources?: true
    requestedUserInfoClaims?: true
    expiresAt?: true
    createdAt?: true
    revoked?: true
    rotatedAt?: true
    rotationReplayResponse?: true
    rotationReplayExpiresAt?: true
    authTime?: true
    confirmation?: true
    scopes?: true
    _all?: true
  }

  export type OauthRefreshTokenAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which oauthRefreshToken to aggregate.
     */
    where?: oauthRefreshTokenWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of oauthRefreshTokens to fetch.
     */
    orderBy?: oauthRefreshTokenOrderByWithRelationInput | oauthRefreshTokenOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: oauthRefreshTokenWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` oauthRefreshTokens from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` oauthRefreshTokens.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned oauthRefreshTokens
    **/
    _count?: true | OauthRefreshTokenCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: OauthRefreshTokenMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: OauthRefreshTokenMaxAggregateInputType
  }

  export type GetOauthRefreshTokenAggregateType<T extends OauthRefreshTokenAggregateArgs> = {
        [P in keyof T & keyof AggregateOauthRefreshToken]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateOauthRefreshToken[P]>
      : GetScalarType<T[P], AggregateOauthRefreshToken[P]>
  }




  export type oauthRefreshTokenGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: oauthRefreshTokenWhereInput
    orderBy?: oauthRefreshTokenOrderByWithAggregationInput | oauthRefreshTokenOrderByWithAggregationInput[]
    by: OauthRefreshTokenScalarFieldEnum[] | OauthRefreshTokenScalarFieldEnum
    having?: oauthRefreshTokenScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: OauthRefreshTokenCountAggregateInputType | true
    _min?: OauthRefreshTokenMinAggregateInputType
    _max?: OauthRefreshTokenMaxAggregateInputType
  }

  export type OauthRefreshTokenGroupByOutputType = {
    id: string
    token: string
    clientId: string
    sessionId: string | null
    userId: string
    referenceId: string | null
    authorizationCodeId: string | null
    resources: string[]
    requestedUserInfoClaims: string[]
    expiresAt: Date
    createdAt: Date
    revoked: Date | null
    rotatedAt: Date | null
    rotationReplayResponse: string | null
    rotationReplayExpiresAt: Date | null
    authTime: Date | null
    confirmation: JsonValue | null
    scopes: string[]
    _count: OauthRefreshTokenCountAggregateOutputType | null
    _min: OauthRefreshTokenMinAggregateOutputType | null
    _max: OauthRefreshTokenMaxAggregateOutputType | null
  }

  type GetOauthRefreshTokenGroupByPayload<T extends oauthRefreshTokenGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<OauthRefreshTokenGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof OauthRefreshTokenGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], OauthRefreshTokenGroupByOutputType[P]>
            : GetScalarType<T[P], OauthRefreshTokenGroupByOutputType[P]>
        }
      >
    >


  export type oauthRefreshTokenSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    token?: boolean
    clientId?: boolean
    sessionId?: boolean
    userId?: boolean
    referenceId?: boolean
    authorizationCodeId?: boolean
    resources?: boolean
    requestedUserInfoClaims?: boolean
    expiresAt?: boolean
    createdAt?: boolean
    revoked?: boolean
    rotatedAt?: boolean
    rotationReplayResponse?: boolean
    rotationReplayExpiresAt?: boolean
    authTime?: boolean
    confirmation?: boolean
    scopes?: boolean
  }, ExtArgs["result"]["oauthRefreshToken"]>

  export type oauthRefreshTokenSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    token?: boolean
    clientId?: boolean
    sessionId?: boolean
    userId?: boolean
    referenceId?: boolean
    authorizationCodeId?: boolean
    resources?: boolean
    requestedUserInfoClaims?: boolean
    expiresAt?: boolean
    createdAt?: boolean
    revoked?: boolean
    rotatedAt?: boolean
    rotationReplayResponse?: boolean
    rotationReplayExpiresAt?: boolean
    authTime?: boolean
    confirmation?: boolean
    scopes?: boolean
  }, ExtArgs["result"]["oauthRefreshToken"]>

  export type oauthRefreshTokenSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    token?: boolean
    clientId?: boolean
    sessionId?: boolean
    userId?: boolean
    referenceId?: boolean
    authorizationCodeId?: boolean
    resources?: boolean
    requestedUserInfoClaims?: boolean
    expiresAt?: boolean
    createdAt?: boolean
    revoked?: boolean
    rotatedAt?: boolean
    rotationReplayResponse?: boolean
    rotationReplayExpiresAt?: boolean
    authTime?: boolean
    confirmation?: boolean
    scopes?: boolean
  }, ExtArgs["result"]["oauthRefreshToken"]>

  export type oauthRefreshTokenSelectScalar = {
    id?: boolean
    token?: boolean
    clientId?: boolean
    sessionId?: boolean
    userId?: boolean
    referenceId?: boolean
    authorizationCodeId?: boolean
    resources?: boolean
    requestedUserInfoClaims?: boolean
    expiresAt?: boolean
    createdAt?: boolean
    revoked?: boolean
    rotatedAt?: boolean
    rotationReplayResponse?: boolean
    rotationReplayExpiresAt?: boolean
    authTime?: boolean
    confirmation?: boolean
    scopes?: boolean
  }

  export type oauthRefreshTokenOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "token" | "clientId" | "sessionId" | "userId" | "referenceId" | "authorizationCodeId" | "resources" | "requestedUserInfoClaims" | "expiresAt" | "createdAt" | "revoked" | "rotatedAt" | "rotationReplayResponse" | "rotationReplayExpiresAt" | "authTime" | "confirmation" | "scopes", ExtArgs["result"]["oauthRefreshToken"]>

  export type $oauthRefreshTokenPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "oauthRefreshToken"
    objects: {}
    scalars: $Extensions.GetPayloadResult<{
      id: string
      token: string
      clientId: string
      sessionId: string | null
      userId: string
      referenceId: string | null
      authorizationCodeId: string | null
      resources: string[]
      requestedUserInfoClaims: string[]
      expiresAt: Date
      createdAt: Date
      revoked: Date | null
      rotatedAt: Date | null
      rotationReplayResponse: string | null
      rotationReplayExpiresAt: Date | null
      authTime: Date | null
      confirmation: Prisma.JsonValue | null
      scopes: string[]
    }, ExtArgs["result"]["oauthRefreshToken"]>
    composites: {}
  }

  type oauthRefreshTokenGetPayload<S extends boolean | null | undefined | oauthRefreshTokenDefaultArgs> = $Result.GetResult<Prisma.$oauthRefreshTokenPayload, S>

  type oauthRefreshTokenCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<oauthRefreshTokenFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: OauthRefreshTokenCountAggregateInputType | true
    }

  export interface oauthRefreshTokenDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['oauthRefreshToken'], meta: { name: 'oauthRefreshToken' } }
    /**
     * Find zero or one OauthRefreshToken that matches the filter.
     * @param {oauthRefreshTokenFindUniqueArgs} args - Arguments to find a OauthRefreshToken
     * @example
     * // Get one OauthRefreshToken
     * const oauthRefreshToken = await prisma.oauthRefreshToken.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends oauthRefreshTokenFindUniqueArgs>(args: SelectSubset<T, oauthRefreshTokenFindUniqueArgs<ExtArgs>>): Prisma__oauthRefreshTokenClient<$Result.GetResult<Prisma.$oauthRefreshTokenPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one OauthRefreshToken that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {oauthRefreshTokenFindUniqueOrThrowArgs} args - Arguments to find a OauthRefreshToken
     * @example
     * // Get one OauthRefreshToken
     * const oauthRefreshToken = await prisma.oauthRefreshToken.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends oauthRefreshTokenFindUniqueOrThrowArgs>(args: SelectSubset<T, oauthRefreshTokenFindUniqueOrThrowArgs<ExtArgs>>): Prisma__oauthRefreshTokenClient<$Result.GetResult<Prisma.$oauthRefreshTokenPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first OauthRefreshToken that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {oauthRefreshTokenFindFirstArgs} args - Arguments to find a OauthRefreshToken
     * @example
     * // Get one OauthRefreshToken
     * const oauthRefreshToken = await prisma.oauthRefreshToken.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends oauthRefreshTokenFindFirstArgs>(args?: SelectSubset<T, oauthRefreshTokenFindFirstArgs<ExtArgs>>): Prisma__oauthRefreshTokenClient<$Result.GetResult<Prisma.$oauthRefreshTokenPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first OauthRefreshToken that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {oauthRefreshTokenFindFirstOrThrowArgs} args - Arguments to find a OauthRefreshToken
     * @example
     * // Get one OauthRefreshToken
     * const oauthRefreshToken = await prisma.oauthRefreshToken.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends oauthRefreshTokenFindFirstOrThrowArgs>(args?: SelectSubset<T, oauthRefreshTokenFindFirstOrThrowArgs<ExtArgs>>): Prisma__oauthRefreshTokenClient<$Result.GetResult<Prisma.$oauthRefreshTokenPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more OauthRefreshTokens that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {oauthRefreshTokenFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all OauthRefreshTokens
     * const oauthRefreshTokens = await prisma.oauthRefreshToken.findMany()
     * 
     * // Get first 10 OauthRefreshTokens
     * const oauthRefreshTokens = await prisma.oauthRefreshToken.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const oauthRefreshTokenWithIdOnly = await prisma.oauthRefreshToken.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends oauthRefreshTokenFindManyArgs>(args?: SelectSubset<T, oauthRefreshTokenFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$oauthRefreshTokenPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a OauthRefreshToken.
     * @param {oauthRefreshTokenCreateArgs} args - Arguments to create a OauthRefreshToken.
     * @example
     * // Create one OauthRefreshToken
     * const OauthRefreshToken = await prisma.oauthRefreshToken.create({
     *   data: {
     *     // ... data to create a OauthRefreshToken
     *   }
     * })
     * 
     */
    create<T extends oauthRefreshTokenCreateArgs>(args: SelectSubset<T, oauthRefreshTokenCreateArgs<ExtArgs>>): Prisma__oauthRefreshTokenClient<$Result.GetResult<Prisma.$oauthRefreshTokenPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many OauthRefreshTokens.
     * @param {oauthRefreshTokenCreateManyArgs} args - Arguments to create many OauthRefreshTokens.
     * @example
     * // Create many OauthRefreshTokens
     * const oauthRefreshToken = await prisma.oauthRefreshToken.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends oauthRefreshTokenCreateManyArgs>(args?: SelectSubset<T, oauthRefreshTokenCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many OauthRefreshTokens and returns the data saved in the database.
     * @param {oauthRefreshTokenCreateManyAndReturnArgs} args - Arguments to create many OauthRefreshTokens.
     * @example
     * // Create many OauthRefreshTokens
     * const oauthRefreshToken = await prisma.oauthRefreshToken.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many OauthRefreshTokens and only return the `id`
     * const oauthRefreshTokenWithIdOnly = await prisma.oauthRefreshToken.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends oauthRefreshTokenCreateManyAndReturnArgs>(args?: SelectSubset<T, oauthRefreshTokenCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$oauthRefreshTokenPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a OauthRefreshToken.
     * @param {oauthRefreshTokenDeleteArgs} args - Arguments to delete one OauthRefreshToken.
     * @example
     * // Delete one OauthRefreshToken
     * const OauthRefreshToken = await prisma.oauthRefreshToken.delete({
     *   where: {
     *     // ... filter to delete one OauthRefreshToken
     *   }
     * })
     * 
     */
    delete<T extends oauthRefreshTokenDeleteArgs>(args: SelectSubset<T, oauthRefreshTokenDeleteArgs<ExtArgs>>): Prisma__oauthRefreshTokenClient<$Result.GetResult<Prisma.$oauthRefreshTokenPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one OauthRefreshToken.
     * @param {oauthRefreshTokenUpdateArgs} args - Arguments to update one OauthRefreshToken.
     * @example
     * // Update one OauthRefreshToken
     * const oauthRefreshToken = await prisma.oauthRefreshToken.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends oauthRefreshTokenUpdateArgs>(args: SelectSubset<T, oauthRefreshTokenUpdateArgs<ExtArgs>>): Prisma__oauthRefreshTokenClient<$Result.GetResult<Prisma.$oauthRefreshTokenPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more OauthRefreshTokens.
     * @param {oauthRefreshTokenDeleteManyArgs} args - Arguments to filter OauthRefreshTokens to delete.
     * @example
     * // Delete a few OauthRefreshTokens
     * const { count } = await prisma.oauthRefreshToken.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends oauthRefreshTokenDeleteManyArgs>(args?: SelectSubset<T, oauthRefreshTokenDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more OauthRefreshTokens.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {oauthRefreshTokenUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many OauthRefreshTokens
     * const oauthRefreshToken = await prisma.oauthRefreshToken.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends oauthRefreshTokenUpdateManyArgs>(args: SelectSubset<T, oauthRefreshTokenUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more OauthRefreshTokens and returns the data updated in the database.
     * @param {oauthRefreshTokenUpdateManyAndReturnArgs} args - Arguments to update many OauthRefreshTokens.
     * @example
     * // Update many OauthRefreshTokens
     * const oauthRefreshToken = await prisma.oauthRefreshToken.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more OauthRefreshTokens and only return the `id`
     * const oauthRefreshTokenWithIdOnly = await prisma.oauthRefreshToken.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends oauthRefreshTokenUpdateManyAndReturnArgs>(args: SelectSubset<T, oauthRefreshTokenUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$oauthRefreshTokenPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one OauthRefreshToken.
     * @param {oauthRefreshTokenUpsertArgs} args - Arguments to update or create a OauthRefreshToken.
     * @example
     * // Update or create a OauthRefreshToken
     * const oauthRefreshToken = await prisma.oauthRefreshToken.upsert({
     *   create: {
     *     // ... data to create a OauthRefreshToken
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the OauthRefreshToken we want to update
     *   }
     * })
     */
    upsert<T extends oauthRefreshTokenUpsertArgs>(args: SelectSubset<T, oauthRefreshTokenUpsertArgs<ExtArgs>>): Prisma__oauthRefreshTokenClient<$Result.GetResult<Prisma.$oauthRefreshTokenPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of OauthRefreshTokens.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {oauthRefreshTokenCountArgs} args - Arguments to filter OauthRefreshTokens to count.
     * @example
     * // Count the number of OauthRefreshTokens
     * const count = await prisma.oauthRefreshToken.count({
     *   where: {
     *     // ... the filter for the OauthRefreshTokens we want to count
     *   }
     * })
    **/
    count<T extends oauthRefreshTokenCountArgs>(
      args?: Subset<T, oauthRefreshTokenCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], OauthRefreshTokenCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a OauthRefreshToken.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {OauthRefreshTokenAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends OauthRefreshTokenAggregateArgs>(args: Subset<T, OauthRefreshTokenAggregateArgs>): Prisma.PrismaPromise<GetOauthRefreshTokenAggregateType<T>>

    /**
     * Group by OauthRefreshToken.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {oauthRefreshTokenGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends oauthRefreshTokenGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: oauthRefreshTokenGroupByArgs['orderBy'] }
        : { orderBy?: oauthRefreshTokenGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, oauthRefreshTokenGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetOauthRefreshTokenGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the oauthRefreshToken model
   */
  readonly fields: oauthRefreshTokenFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for oauthRefreshToken.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__oauthRefreshTokenClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the oauthRefreshToken model
   */
  interface oauthRefreshTokenFieldRefs {
    readonly id: FieldRef<"oauthRefreshToken", 'String'>
    readonly token: FieldRef<"oauthRefreshToken", 'String'>
    readonly clientId: FieldRef<"oauthRefreshToken", 'String'>
    readonly sessionId: FieldRef<"oauthRefreshToken", 'String'>
    readonly userId: FieldRef<"oauthRefreshToken", 'String'>
    readonly referenceId: FieldRef<"oauthRefreshToken", 'String'>
    readonly authorizationCodeId: FieldRef<"oauthRefreshToken", 'String'>
    readonly resources: FieldRef<"oauthRefreshToken", 'String[]'>
    readonly requestedUserInfoClaims: FieldRef<"oauthRefreshToken", 'String[]'>
    readonly expiresAt: FieldRef<"oauthRefreshToken", 'DateTime'>
    readonly createdAt: FieldRef<"oauthRefreshToken", 'DateTime'>
    readonly revoked: FieldRef<"oauthRefreshToken", 'DateTime'>
    readonly rotatedAt: FieldRef<"oauthRefreshToken", 'DateTime'>
    readonly rotationReplayResponse: FieldRef<"oauthRefreshToken", 'String'>
    readonly rotationReplayExpiresAt: FieldRef<"oauthRefreshToken", 'DateTime'>
    readonly authTime: FieldRef<"oauthRefreshToken", 'DateTime'>
    readonly confirmation: FieldRef<"oauthRefreshToken", 'Json'>
    readonly scopes: FieldRef<"oauthRefreshToken", 'String[]'>
  }
    

  // Custom InputTypes
  /**
   * oauthRefreshToken findUnique
   */
  export type oauthRefreshTokenFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthRefreshToken
     */
    select?: oauthRefreshTokenSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthRefreshToken
     */
    omit?: oauthRefreshTokenOmit<ExtArgs> | null
    /**
     * Filter, which oauthRefreshToken to fetch.
     */
    where: oauthRefreshTokenWhereUniqueInput
  }

  /**
   * oauthRefreshToken findUniqueOrThrow
   */
  export type oauthRefreshTokenFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthRefreshToken
     */
    select?: oauthRefreshTokenSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthRefreshToken
     */
    omit?: oauthRefreshTokenOmit<ExtArgs> | null
    /**
     * Filter, which oauthRefreshToken to fetch.
     */
    where: oauthRefreshTokenWhereUniqueInput
  }

  /**
   * oauthRefreshToken findFirst
   */
  export type oauthRefreshTokenFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthRefreshToken
     */
    select?: oauthRefreshTokenSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthRefreshToken
     */
    omit?: oauthRefreshTokenOmit<ExtArgs> | null
    /**
     * Filter, which oauthRefreshToken to fetch.
     */
    where?: oauthRefreshTokenWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of oauthRefreshTokens to fetch.
     */
    orderBy?: oauthRefreshTokenOrderByWithRelationInput | oauthRefreshTokenOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for oauthRefreshTokens.
     */
    cursor?: oauthRefreshTokenWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` oauthRefreshTokens from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` oauthRefreshTokens.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of oauthRefreshTokens.
     */
    distinct?: OauthRefreshTokenScalarFieldEnum | OauthRefreshTokenScalarFieldEnum[]
  }

  /**
   * oauthRefreshToken findFirstOrThrow
   */
  export type oauthRefreshTokenFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthRefreshToken
     */
    select?: oauthRefreshTokenSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthRefreshToken
     */
    omit?: oauthRefreshTokenOmit<ExtArgs> | null
    /**
     * Filter, which oauthRefreshToken to fetch.
     */
    where?: oauthRefreshTokenWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of oauthRefreshTokens to fetch.
     */
    orderBy?: oauthRefreshTokenOrderByWithRelationInput | oauthRefreshTokenOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for oauthRefreshTokens.
     */
    cursor?: oauthRefreshTokenWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` oauthRefreshTokens from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` oauthRefreshTokens.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of oauthRefreshTokens.
     */
    distinct?: OauthRefreshTokenScalarFieldEnum | OauthRefreshTokenScalarFieldEnum[]
  }

  /**
   * oauthRefreshToken findMany
   */
  export type oauthRefreshTokenFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthRefreshToken
     */
    select?: oauthRefreshTokenSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthRefreshToken
     */
    omit?: oauthRefreshTokenOmit<ExtArgs> | null
    /**
     * Filter, which oauthRefreshTokens to fetch.
     */
    where?: oauthRefreshTokenWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of oauthRefreshTokens to fetch.
     */
    orderBy?: oauthRefreshTokenOrderByWithRelationInput | oauthRefreshTokenOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing oauthRefreshTokens.
     */
    cursor?: oauthRefreshTokenWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` oauthRefreshTokens from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` oauthRefreshTokens.
     */
    skip?: number
    distinct?: OauthRefreshTokenScalarFieldEnum | OauthRefreshTokenScalarFieldEnum[]
  }

  /**
   * oauthRefreshToken create
   */
  export type oauthRefreshTokenCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthRefreshToken
     */
    select?: oauthRefreshTokenSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthRefreshToken
     */
    omit?: oauthRefreshTokenOmit<ExtArgs> | null
    /**
     * The data needed to create a oauthRefreshToken.
     */
    data: XOR<oauthRefreshTokenCreateInput, oauthRefreshTokenUncheckedCreateInput>
  }

  /**
   * oauthRefreshToken createMany
   */
  export type oauthRefreshTokenCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many oauthRefreshTokens.
     */
    data: oauthRefreshTokenCreateManyInput | oauthRefreshTokenCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * oauthRefreshToken createManyAndReturn
   */
  export type oauthRefreshTokenCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthRefreshToken
     */
    select?: oauthRefreshTokenSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the oauthRefreshToken
     */
    omit?: oauthRefreshTokenOmit<ExtArgs> | null
    /**
     * The data used to create many oauthRefreshTokens.
     */
    data: oauthRefreshTokenCreateManyInput | oauthRefreshTokenCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * oauthRefreshToken update
   */
  export type oauthRefreshTokenUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthRefreshToken
     */
    select?: oauthRefreshTokenSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthRefreshToken
     */
    omit?: oauthRefreshTokenOmit<ExtArgs> | null
    /**
     * The data needed to update a oauthRefreshToken.
     */
    data: XOR<oauthRefreshTokenUpdateInput, oauthRefreshTokenUncheckedUpdateInput>
    /**
     * Choose, which oauthRefreshToken to update.
     */
    where: oauthRefreshTokenWhereUniqueInput
  }

  /**
   * oauthRefreshToken updateMany
   */
  export type oauthRefreshTokenUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update oauthRefreshTokens.
     */
    data: XOR<oauthRefreshTokenUpdateManyMutationInput, oauthRefreshTokenUncheckedUpdateManyInput>
    /**
     * Filter which oauthRefreshTokens to update
     */
    where?: oauthRefreshTokenWhereInput
    /**
     * Limit how many oauthRefreshTokens to update.
     */
    limit?: number
  }

  /**
   * oauthRefreshToken updateManyAndReturn
   */
  export type oauthRefreshTokenUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthRefreshToken
     */
    select?: oauthRefreshTokenSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the oauthRefreshToken
     */
    omit?: oauthRefreshTokenOmit<ExtArgs> | null
    /**
     * The data used to update oauthRefreshTokens.
     */
    data: XOR<oauthRefreshTokenUpdateManyMutationInput, oauthRefreshTokenUncheckedUpdateManyInput>
    /**
     * Filter which oauthRefreshTokens to update
     */
    where?: oauthRefreshTokenWhereInput
    /**
     * Limit how many oauthRefreshTokens to update.
     */
    limit?: number
  }

  /**
   * oauthRefreshToken upsert
   */
  export type oauthRefreshTokenUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthRefreshToken
     */
    select?: oauthRefreshTokenSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthRefreshToken
     */
    omit?: oauthRefreshTokenOmit<ExtArgs> | null
    /**
     * The filter to search for the oauthRefreshToken to update in case it exists.
     */
    where: oauthRefreshTokenWhereUniqueInput
    /**
     * In case the oauthRefreshToken found by the `where` argument doesn't exist, create a new oauthRefreshToken with this data.
     */
    create: XOR<oauthRefreshTokenCreateInput, oauthRefreshTokenUncheckedCreateInput>
    /**
     * In case the oauthRefreshToken was found with the provided `where` argument, update it with this data.
     */
    update: XOR<oauthRefreshTokenUpdateInput, oauthRefreshTokenUncheckedUpdateInput>
  }

  /**
   * oauthRefreshToken delete
   */
  export type oauthRefreshTokenDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthRefreshToken
     */
    select?: oauthRefreshTokenSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthRefreshToken
     */
    omit?: oauthRefreshTokenOmit<ExtArgs> | null
    /**
     * Filter which oauthRefreshToken to delete.
     */
    where: oauthRefreshTokenWhereUniqueInput
  }

  /**
   * oauthRefreshToken deleteMany
   */
  export type oauthRefreshTokenDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which oauthRefreshTokens to delete
     */
    where?: oauthRefreshTokenWhereInput
    /**
     * Limit how many oauthRefreshTokens to delete.
     */
    limit?: number
  }

  /**
   * oauthRefreshToken without action
   */
  export type oauthRefreshTokenDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthRefreshToken
     */
    select?: oauthRefreshTokenSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthRefreshToken
     */
    omit?: oauthRefreshTokenOmit<ExtArgs> | null
  }


  /**
   * Model oauthAccessToken
   */

  export type AggregateOauthAccessToken = {
    _count: OauthAccessTokenCountAggregateOutputType | null
    _min: OauthAccessTokenMinAggregateOutputType | null
    _max: OauthAccessTokenMaxAggregateOutputType | null
  }

  export type OauthAccessTokenMinAggregateOutputType = {
    id: string | null
    token: string | null
    clientId: string | null
    sessionId: string | null
    userId: string | null
    referenceId: string | null
    authorizationCodeId: string | null
    refreshId: string | null
    expiresAt: Date | null
    createdAt: Date | null
    revoked: Date | null
  }

  export type OauthAccessTokenMaxAggregateOutputType = {
    id: string | null
    token: string | null
    clientId: string | null
    sessionId: string | null
    userId: string | null
    referenceId: string | null
    authorizationCodeId: string | null
    refreshId: string | null
    expiresAt: Date | null
    createdAt: Date | null
    revoked: Date | null
  }

  export type OauthAccessTokenCountAggregateOutputType = {
    id: number
    token: number
    clientId: number
    sessionId: number
    userId: number
    referenceId: number
    authorizationCodeId: number
    resources: number
    requestedUserInfoClaims: number
    refreshId: number
    expiresAt: number
    createdAt: number
    revoked: number
    confirmation: number
    scopes: number
    _all: number
  }


  export type OauthAccessTokenMinAggregateInputType = {
    id?: true
    token?: true
    clientId?: true
    sessionId?: true
    userId?: true
    referenceId?: true
    authorizationCodeId?: true
    refreshId?: true
    expiresAt?: true
    createdAt?: true
    revoked?: true
  }

  export type OauthAccessTokenMaxAggregateInputType = {
    id?: true
    token?: true
    clientId?: true
    sessionId?: true
    userId?: true
    referenceId?: true
    authorizationCodeId?: true
    refreshId?: true
    expiresAt?: true
    createdAt?: true
    revoked?: true
  }

  export type OauthAccessTokenCountAggregateInputType = {
    id?: true
    token?: true
    clientId?: true
    sessionId?: true
    userId?: true
    referenceId?: true
    authorizationCodeId?: true
    resources?: true
    requestedUserInfoClaims?: true
    refreshId?: true
    expiresAt?: true
    createdAt?: true
    revoked?: true
    confirmation?: true
    scopes?: true
    _all?: true
  }

  export type OauthAccessTokenAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which oauthAccessToken to aggregate.
     */
    where?: oauthAccessTokenWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of oauthAccessTokens to fetch.
     */
    orderBy?: oauthAccessTokenOrderByWithRelationInput | oauthAccessTokenOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: oauthAccessTokenWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` oauthAccessTokens from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` oauthAccessTokens.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned oauthAccessTokens
    **/
    _count?: true | OauthAccessTokenCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: OauthAccessTokenMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: OauthAccessTokenMaxAggregateInputType
  }

  export type GetOauthAccessTokenAggregateType<T extends OauthAccessTokenAggregateArgs> = {
        [P in keyof T & keyof AggregateOauthAccessToken]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateOauthAccessToken[P]>
      : GetScalarType<T[P], AggregateOauthAccessToken[P]>
  }




  export type oauthAccessTokenGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: oauthAccessTokenWhereInput
    orderBy?: oauthAccessTokenOrderByWithAggregationInput | oauthAccessTokenOrderByWithAggregationInput[]
    by: OauthAccessTokenScalarFieldEnum[] | OauthAccessTokenScalarFieldEnum
    having?: oauthAccessTokenScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: OauthAccessTokenCountAggregateInputType | true
    _min?: OauthAccessTokenMinAggregateInputType
    _max?: OauthAccessTokenMaxAggregateInputType
  }

  export type OauthAccessTokenGroupByOutputType = {
    id: string
    token: string
    clientId: string
    sessionId: string | null
    userId: string | null
    referenceId: string | null
    authorizationCodeId: string | null
    resources: string[]
    requestedUserInfoClaims: string[]
    refreshId: string | null
    expiresAt: Date
    createdAt: Date
    revoked: Date | null
    confirmation: JsonValue | null
    scopes: string[]
    _count: OauthAccessTokenCountAggregateOutputType | null
    _min: OauthAccessTokenMinAggregateOutputType | null
    _max: OauthAccessTokenMaxAggregateOutputType | null
  }

  type GetOauthAccessTokenGroupByPayload<T extends oauthAccessTokenGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<OauthAccessTokenGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof OauthAccessTokenGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], OauthAccessTokenGroupByOutputType[P]>
            : GetScalarType<T[P], OauthAccessTokenGroupByOutputType[P]>
        }
      >
    >


  export type oauthAccessTokenSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    token?: boolean
    clientId?: boolean
    sessionId?: boolean
    userId?: boolean
    referenceId?: boolean
    authorizationCodeId?: boolean
    resources?: boolean
    requestedUserInfoClaims?: boolean
    refreshId?: boolean
    expiresAt?: boolean
    createdAt?: boolean
    revoked?: boolean
    confirmation?: boolean
    scopes?: boolean
  }, ExtArgs["result"]["oauthAccessToken"]>

  export type oauthAccessTokenSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    token?: boolean
    clientId?: boolean
    sessionId?: boolean
    userId?: boolean
    referenceId?: boolean
    authorizationCodeId?: boolean
    resources?: boolean
    requestedUserInfoClaims?: boolean
    refreshId?: boolean
    expiresAt?: boolean
    createdAt?: boolean
    revoked?: boolean
    confirmation?: boolean
    scopes?: boolean
  }, ExtArgs["result"]["oauthAccessToken"]>

  export type oauthAccessTokenSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    token?: boolean
    clientId?: boolean
    sessionId?: boolean
    userId?: boolean
    referenceId?: boolean
    authorizationCodeId?: boolean
    resources?: boolean
    requestedUserInfoClaims?: boolean
    refreshId?: boolean
    expiresAt?: boolean
    createdAt?: boolean
    revoked?: boolean
    confirmation?: boolean
    scopes?: boolean
  }, ExtArgs["result"]["oauthAccessToken"]>

  export type oauthAccessTokenSelectScalar = {
    id?: boolean
    token?: boolean
    clientId?: boolean
    sessionId?: boolean
    userId?: boolean
    referenceId?: boolean
    authorizationCodeId?: boolean
    resources?: boolean
    requestedUserInfoClaims?: boolean
    refreshId?: boolean
    expiresAt?: boolean
    createdAt?: boolean
    revoked?: boolean
    confirmation?: boolean
    scopes?: boolean
  }

  export type oauthAccessTokenOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "token" | "clientId" | "sessionId" | "userId" | "referenceId" | "authorizationCodeId" | "resources" | "requestedUserInfoClaims" | "refreshId" | "expiresAt" | "createdAt" | "revoked" | "confirmation" | "scopes", ExtArgs["result"]["oauthAccessToken"]>

  export type $oauthAccessTokenPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "oauthAccessToken"
    objects: {}
    scalars: $Extensions.GetPayloadResult<{
      id: string
      token: string
      clientId: string
      sessionId: string | null
      userId: string | null
      referenceId: string | null
      authorizationCodeId: string | null
      resources: string[]
      requestedUserInfoClaims: string[]
      refreshId: string | null
      expiresAt: Date
      createdAt: Date
      revoked: Date | null
      confirmation: Prisma.JsonValue | null
      scopes: string[]
    }, ExtArgs["result"]["oauthAccessToken"]>
    composites: {}
  }

  type oauthAccessTokenGetPayload<S extends boolean | null | undefined | oauthAccessTokenDefaultArgs> = $Result.GetResult<Prisma.$oauthAccessTokenPayload, S>

  type oauthAccessTokenCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<oauthAccessTokenFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: OauthAccessTokenCountAggregateInputType | true
    }

  export interface oauthAccessTokenDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['oauthAccessToken'], meta: { name: 'oauthAccessToken' } }
    /**
     * Find zero or one OauthAccessToken that matches the filter.
     * @param {oauthAccessTokenFindUniqueArgs} args - Arguments to find a OauthAccessToken
     * @example
     * // Get one OauthAccessToken
     * const oauthAccessToken = await prisma.oauthAccessToken.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends oauthAccessTokenFindUniqueArgs>(args: SelectSubset<T, oauthAccessTokenFindUniqueArgs<ExtArgs>>): Prisma__oauthAccessTokenClient<$Result.GetResult<Prisma.$oauthAccessTokenPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one OauthAccessToken that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {oauthAccessTokenFindUniqueOrThrowArgs} args - Arguments to find a OauthAccessToken
     * @example
     * // Get one OauthAccessToken
     * const oauthAccessToken = await prisma.oauthAccessToken.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends oauthAccessTokenFindUniqueOrThrowArgs>(args: SelectSubset<T, oauthAccessTokenFindUniqueOrThrowArgs<ExtArgs>>): Prisma__oauthAccessTokenClient<$Result.GetResult<Prisma.$oauthAccessTokenPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first OauthAccessToken that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {oauthAccessTokenFindFirstArgs} args - Arguments to find a OauthAccessToken
     * @example
     * // Get one OauthAccessToken
     * const oauthAccessToken = await prisma.oauthAccessToken.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends oauthAccessTokenFindFirstArgs>(args?: SelectSubset<T, oauthAccessTokenFindFirstArgs<ExtArgs>>): Prisma__oauthAccessTokenClient<$Result.GetResult<Prisma.$oauthAccessTokenPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first OauthAccessToken that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {oauthAccessTokenFindFirstOrThrowArgs} args - Arguments to find a OauthAccessToken
     * @example
     * // Get one OauthAccessToken
     * const oauthAccessToken = await prisma.oauthAccessToken.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends oauthAccessTokenFindFirstOrThrowArgs>(args?: SelectSubset<T, oauthAccessTokenFindFirstOrThrowArgs<ExtArgs>>): Prisma__oauthAccessTokenClient<$Result.GetResult<Prisma.$oauthAccessTokenPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more OauthAccessTokens that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {oauthAccessTokenFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all OauthAccessTokens
     * const oauthAccessTokens = await prisma.oauthAccessToken.findMany()
     * 
     * // Get first 10 OauthAccessTokens
     * const oauthAccessTokens = await prisma.oauthAccessToken.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const oauthAccessTokenWithIdOnly = await prisma.oauthAccessToken.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends oauthAccessTokenFindManyArgs>(args?: SelectSubset<T, oauthAccessTokenFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$oauthAccessTokenPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a OauthAccessToken.
     * @param {oauthAccessTokenCreateArgs} args - Arguments to create a OauthAccessToken.
     * @example
     * // Create one OauthAccessToken
     * const OauthAccessToken = await prisma.oauthAccessToken.create({
     *   data: {
     *     // ... data to create a OauthAccessToken
     *   }
     * })
     * 
     */
    create<T extends oauthAccessTokenCreateArgs>(args: SelectSubset<T, oauthAccessTokenCreateArgs<ExtArgs>>): Prisma__oauthAccessTokenClient<$Result.GetResult<Prisma.$oauthAccessTokenPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many OauthAccessTokens.
     * @param {oauthAccessTokenCreateManyArgs} args - Arguments to create many OauthAccessTokens.
     * @example
     * // Create many OauthAccessTokens
     * const oauthAccessToken = await prisma.oauthAccessToken.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends oauthAccessTokenCreateManyArgs>(args?: SelectSubset<T, oauthAccessTokenCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many OauthAccessTokens and returns the data saved in the database.
     * @param {oauthAccessTokenCreateManyAndReturnArgs} args - Arguments to create many OauthAccessTokens.
     * @example
     * // Create many OauthAccessTokens
     * const oauthAccessToken = await prisma.oauthAccessToken.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many OauthAccessTokens and only return the `id`
     * const oauthAccessTokenWithIdOnly = await prisma.oauthAccessToken.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends oauthAccessTokenCreateManyAndReturnArgs>(args?: SelectSubset<T, oauthAccessTokenCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$oauthAccessTokenPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a OauthAccessToken.
     * @param {oauthAccessTokenDeleteArgs} args - Arguments to delete one OauthAccessToken.
     * @example
     * // Delete one OauthAccessToken
     * const OauthAccessToken = await prisma.oauthAccessToken.delete({
     *   where: {
     *     // ... filter to delete one OauthAccessToken
     *   }
     * })
     * 
     */
    delete<T extends oauthAccessTokenDeleteArgs>(args: SelectSubset<T, oauthAccessTokenDeleteArgs<ExtArgs>>): Prisma__oauthAccessTokenClient<$Result.GetResult<Prisma.$oauthAccessTokenPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one OauthAccessToken.
     * @param {oauthAccessTokenUpdateArgs} args - Arguments to update one OauthAccessToken.
     * @example
     * // Update one OauthAccessToken
     * const oauthAccessToken = await prisma.oauthAccessToken.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends oauthAccessTokenUpdateArgs>(args: SelectSubset<T, oauthAccessTokenUpdateArgs<ExtArgs>>): Prisma__oauthAccessTokenClient<$Result.GetResult<Prisma.$oauthAccessTokenPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more OauthAccessTokens.
     * @param {oauthAccessTokenDeleteManyArgs} args - Arguments to filter OauthAccessTokens to delete.
     * @example
     * // Delete a few OauthAccessTokens
     * const { count } = await prisma.oauthAccessToken.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends oauthAccessTokenDeleteManyArgs>(args?: SelectSubset<T, oauthAccessTokenDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more OauthAccessTokens.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {oauthAccessTokenUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many OauthAccessTokens
     * const oauthAccessToken = await prisma.oauthAccessToken.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends oauthAccessTokenUpdateManyArgs>(args: SelectSubset<T, oauthAccessTokenUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more OauthAccessTokens and returns the data updated in the database.
     * @param {oauthAccessTokenUpdateManyAndReturnArgs} args - Arguments to update many OauthAccessTokens.
     * @example
     * // Update many OauthAccessTokens
     * const oauthAccessToken = await prisma.oauthAccessToken.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more OauthAccessTokens and only return the `id`
     * const oauthAccessTokenWithIdOnly = await prisma.oauthAccessToken.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends oauthAccessTokenUpdateManyAndReturnArgs>(args: SelectSubset<T, oauthAccessTokenUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$oauthAccessTokenPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one OauthAccessToken.
     * @param {oauthAccessTokenUpsertArgs} args - Arguments to update or create a OauthAccessToken.
     * @example
     * // Update or create a OauthAccessToken
     * const oauthAccessToken = await prisma.oauthAccessToken.upsert({
     *   create: {
     *     // ... data to create a OauthAccessToken
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the OauthAccessToken we want to update
     *   }
     * })
     */
    upsert<T extends oauthAccessTokenUpsertArgs>(args: SelectSubset<T, oauthAccessTokenUpsertArgs<ExtArgs>>): Prisma__oauthAccessTokenClient<$Result.GetResult<Prisma.$oauthAccessTokenPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of OauthAccessTokens.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {oauthAccessTokenCountArgs} args - Arguments to filter OauthAccessTokens to count.
     * @example
     * // Count the number of OauthAccessTokens
     * const count = await prisma.oauthAccessToken.count({
     *   where: {
     *     // ... the filter for the OauthAccessTokens we want to count
     *   }
     * })
    **/
    count<T extends oauthAccessTokenCountArgs>(
      args?: Subset<T, oauthAccessTokenCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], OauthAccessTokenCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a OauthAccessToken.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {OauthAccessTokenAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends OauthAccessTokenAggregateArgs>(args: Subset<T, OauthAccessTokenAggregateArgs>): Prisma.PrismaPromise<GetOauthAccessTokenAggregateType<T>>

    /**
     * Group by OauthAccessToken.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {oauthAccessTokenGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends oauthAccessTokenGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: oauthAccessTokenGroupByArgs['orderBy'] }
        : { orderBy?: oauthAccessTokenGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, oauthAccessTokenGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetOauthAccessTokenGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the oauthAccessToken model
   */
  readonly fields: oauthAccessTokenFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for oauthAccessToken.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__oauthAccessTokenClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the oauthAccessToken model
   */
  interface oauthAccessTokenFieldRefs {
    readonly id: FieldRef<"oauthAccessToken", 'String'>
    readonly token: FieldRef<"oauthAccessToken", 'String'>
    readonly clientId: FieldRef<"oauthAccessToken", 'String'>
    readonly sessionId: FieldRef<"oauthAccessToken", 'String'>
    readonly userId: FieldRef<"oauthAccessToken", 'String'>
    readonly referenceId: FieldRef<"oauthAccessToken", 'String'>
    readonly authorizationCodeId: FieldRef<"oauthAccessToken", 'String'>
    readonly resources: FieldRef<"oauthAccessToken", 'String[]'>
    readonly requestedUserInfoClaims: FieldRef<"oauthAccessToken", 'String[]'>
    readonly refreshId: FieldRef<"oauthAccessToken", 'String'>
    readonly expiresAt: FieldRef<"oauthAccessToken", 'DateTime'>
    readonly createdAt: FieldRef<"oauthAccessToken", 'DateTime'>
    readonly revoked: FieldRef<"oauthAccessToken", 'DateTime'>
    readonly confirmation: FieldRef<"oauthAccessToken", 'Json'>
    readonly scopes: FieldRef<"oauthAccessToken", 'String[]'>
  }
    

  // Custom InputTypes
  /**
   * oauthAccessToken findUnique
   */
  export type oauthAccessTokenFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthAccessToken
     */
    select?: oauthAccessTokenSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthAccessToken
     */
    omit?: oauthAccessTokenOmit<ExtArgs> | null
    /**
     * Filter, which oauthAccessToken to fetch.
     */
    where: oauthAccessTokenWhereUniqueInput
  }

  /**
   * oauthAccessToken findUniqueOrThrow
   */
  export type oauthAccessTokenFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthAccessToken
     */
    select?: oauthAccessTokenSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthAccessToken
     */
    omit?: oauthAccessTokenOmit<ExtArgs> | null
    /**
     * Filter, which oauthAccessToken to fetch.
     */
    where: oauthAccessTokenWhereUniqueInput
  }

  /**
   * oauthAccessToken findFirst
   */
  export type oauthAccessTokenFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthAccessToken
     */
    select?: oauthAccessTokenSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthAccessToken
     */
    omit?: oauthAccessTokenOmit<ExtArgs> | null
    /**
     * Filter, which oauthAccessToken to fetch.
     */
    where?: oauthAccessTokenWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of oauthAccessTokens to fetch.
     */
    orderBy?: oauthAccessTokenOrderByWithRelationInput | oauthAccessTokenOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for oauthAccessTokens.
     */
    cursor?: oauthAccessTokenWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` oauthAccessTokens from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` oauthAccessTokens.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of oauthAccessTokens.
     */
    distinct?: OauthAccessTokenScalarFieldEnum | OauthAccessTokenScalarFieldEnum[]
  }

  /**
   * oauthAccessToken findFirstOrThrow
   */
  export type oauthAccessTokenFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthAccessToken
     */
    select?: oauthAccessTokenSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthAccessToken
     */
    omit?: oauthAccessTokenOmit<ExtArgs> | null
    /**
     * Filter, which oauthAccessToken to fetch.
     */
    where?: oauthAccessTokenWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of oauthAccessTokens to fetch.
     */
    orderBy?: oauthAccessTokenOrderByWithRelationInput | oauthAccessTokenOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for oauthAccessTokens.
     */
    cursor?: oauthAccessTokenWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` oauthAccessTokens from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` oauthAccessTokens.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of oauthAccessTokens.
     */
    distinct?: OauthAccessTokenScalarFieldEnum | OauthAccessTokenScalarFieldEnum[]
  }

  /**
   * oauthAccessToken findMany
   */
  export type oauthAccessTokenFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthAccessToken
     */
    select?: oauthAccessTokenSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthAccessToken
     */
    omit?: oauthAccessTokenOmit<ExtArgs> | null
    /**
     * Filter, which oauthAccessTokens to fetch.
     */
    where?: oauthAccessTokenWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of oauthAccessTokens to fetch.
     */
    orderBy?: oauthAccessTokenOrderByWithRelationInput | oauthAccessTokenOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing oauthAccessTokens.
     */
    cursor?: oauthAccessTokenWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` oauthAccessTokens from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` oauthAccessTokens.
     */
    skip?: number
    distinct?: OauthAccessTokenScalarFieldEnum | OauthAccessTokenScalarFieldEnum[]
  }

  /**
   * oauthAccessToken create
   */
  export type oauthAccessTokenCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthAccessToken
     */
    select?: oauthAccessTokenSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthAccessToken
     */
    omit?: oauthAccessTokenOmit<ExtArgs> | null
    /**
     * The data needed to create a oauthAccessToken.
     */
    data: XOR<oauthAccessTokenCreateInput, oauthAccessTokenUncheckedCreateInput>
  }

  /**
   * oauthAccessToken createMany
   */
  export type oauthAccessTokenCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many oauthAccessTokens.
     */
    data: oauthAccessTokenCreateManyInput | oauthAccessTokenCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * oauthAccessToken createManyAndReturn
   */
  export type oauthAccessTokenCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthAccessToken
     */
    select?: oauthAccessTokenSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the oauthAccessToken
     */
    omit?: oauthAccessTokenOmit<ExtArgs> | null
    /**
     * The data used to create many oauthAccessTokens.
     */
    data: oauthAccessTokenCreateManyInput | oauthAccessTokenCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * oauthAccessToken update
   */
  export type oauthAccessTokenUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthAccessToken
     */
    select?: oauthAccessTokenSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthAccessToken
     */
    omit?: oauthAccessTokenOmit<ExtArgs> | null
    /**
     * The data needed to update a oauthAccessToken.
     */
    data: XOR<oauthAccessTokenUpdateInput, oauthAccessTokenUncheckedUpdateInput>
    /**
     * Choose, which oauthAccessToken to update.
     */
    where: oauthAccessTokenWhereUniqueInput
  }

  /**
   * oauthAccessToken updateMany
   */
  export type oauthAccessTokenUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update oauthAccessTokens.
     */
    data: XOR<oauthAccessTokenUpdateManyMutationInput, oauthAccessTokenUncheckedUpdateManyInput>
    /**
     * Filter which oauthAccessTokens to update
     */
    where?: oauthAccessTokenWhereInput
    /**
     * Limit how many oauthAccessTokens to update.
     */
    limit?: number
  }

  /**
   * oauthAccessToken updateManyAndReturn
   */
  export type oauthAccessTokenUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthAccessToken
     */
    select?: oauthAccessTokenSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the oauthAccessToken
     */
    omit?: oauthAccessTokenOmit<ExtArgs> | null
    /**
     * The data used to update oauthAccessTokens.
     */
    data: XOR<oauthAccessTokenUpdateManyMutationInput, oauthAccessTokenUncheckedUpdateManyInput>
    /**
     * Filter which oauthAccessTokens to update
     */
    where?: oauthAccessTokenWhereInput
    /**
     * Limit how many oauthAccessTokens to update.
     */
    limit?: number
  }

  /**
   * oauthAccessToken upsert
   */
  export type oauthAccessTokenUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthAccessToken
     */
    select?: oauthAccessTokenSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthAccessToken
     */
    omit?: oauthAccessTokenOmit<ExtArgs> | null
    /**
     * The filter to search for the oauthAccessToken to update in case it exists.
     */
    where: oauthAccessTokenWhereUniqueInput
    /**
     * In case the oauthAccessToken found by the `where` argument doesn't exist, create a new oauthAccessToken with this data.
     */
    create: XOR<oauthAccessTokenCreateInput, oauthAccessTokenUncheckedCreateInput>
    /**
     * In case the oauthAccessToken was found with the provided `where` argument, update it with this data.
     */
    update: XOR<oauthAccessTokenUpdateInput, oauthAccessTokenUncheckedUpdateInput>
  }

  /**
   * oauthAccessToken delete
   */
  export type oauthAccessTokenDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthAccessToken
     */
    select?: oauthAccessTokenSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthAccessToken
     */
    omit?: oauthAccessTokenOmit<ExtArgs> | null
    /**
     * Filter which oauthAccessToken to delete.
     */
    where: oauthAccessTokenWhereUniqueInput
  }

  /**
   * oauthAccessToken deleteMany
   */
  export type oauthAccessTokenDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which oauthAccessTokens to delete
     */
    where?: oauthAccessTokenWhereInput
    /**
     * Limit how many oauthAccessTokens to delete.
     */
    limit?: number
  }

  /**
   * oauthAccessToken without action
   */
  export type oauthAccessTokenDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthAccessToken
     */
    select?: oauthAccessTokenSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthAccessToken
     */
    omit?: oauthAccessTokenOmit<ExtArgs> | null
  }


  /**
   * Model oauthConsent
   */

  export type AggregateOauthConsent = {
    _count: OauthConsentCountAggregateOutputType | null
    _min: OauthConsentMinAggregateOutputType | null
    _max: OauthConsentMaxAggregateOutputType | null
  }

  export type OauthConsentMinAggregateOutputType = {
    id: string | null
    clientId: string | null
    userId: string | null
    referenceId: string | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type OauthConsentMaxAggregateOutputType = {
    id: string | null
    clientId: string | null
    userId: string | null
    referenceId: string | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type OauthConsentCountAggregateOutputType = {
    id: number
    clientId: number
    userId: number
    referenceId: number
    resources: number
    requestedUserInfoClaims: number
    scopes: number
    createdAt: number
    updatedAt: number
    _all: number
  }


  export type OauthConsentMinAggregateInputType = {
    id?: true
    clientId?: true
    userId?: true
    referenceId?: true
    createdAt?: true
    updatedAt?: true
  }

  export type OauthConsentMaxAggregateInputType = {
    id?: true
    clientId?: true
    userId?: true
    referenceId?: true
    createdAt?: true
    updatedAt?: true
  }

  export type OauthConsentCountAggregateInputType = {
    id?: true
    clientId?: true
    userId?: true
    referenceId?: true
    resources?: true
    requestedUserInfoClaims?: true
    scopes?: true
    createdAt?: true
    updatedAt?: true
    _all?: true
  }

  export type OauthConsentAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which oauthConsent to aggregate.
     */
    where?: oauthConsentWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of oauthConsents to fetch.
     */
    orderBy?: oauthConsentOrderByWithRelationInput | oauthConsentOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: oauthConsentWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` oauthConsents from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` oauthConsents.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned oauthConsents
    **/
    _count?: true | OauthConsentCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: OauthConsentMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: OauthConsentMaxAggregateInputType
  }

  export type GetOauthConsentAggregateType<T extends OauthConsentAggregateArgs> = {
        [P in keyof T & keyof AggregateOauthConsent]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateOauthConsent[P]>
      : GetScalarType<T[P], AggregateOauthConsent[P]>
  }




  export type oauthConsentGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: oauthConsentWhereInput
    orderBy?: oauthConsentOrderByWithAggregationInput | oauthConsentOrderByWithAggregationInput[]
    by: OauthConsentScalarFieldEnum[] | OauthConsentScalarFieldEnum
    having?: oauthConsentScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: OauthConsentCountAggregateInputType | true
    _min?: OauthConsentMinAggregateInputType
    _max?: OauthConsentMaxAggregateInputType
  }

  export type OauthConsentGroupByOutputType = {
    id: string
    clientId: string
    userId: string | null
    referenceId: string | null
    resources: string[]
    requestedUserInfoClaims: string[]
    scopes: string[]
    createdAt: Date
    updatedAt: Date
    _count: OauthConsentCountAggregateOutputType | null
    _min: OauthConsentMinAggregateOutputType | null
    _max: OauthConsentMaxAggregateOutputType | null
  }

  type GetOauthConsentGroupByPayload<T extends oauthConsentGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<OauthConsentGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof OauthConsentGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], OauthConsentGroupByOutputType[P]>
            : GetScalarType<T[P], OauthConsentGroupByOutputType[P]>
        }
      >
    >


  export type oauthConsentSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    clientId?: boolean
    userId?: boolean
    referenceId?: boolean
    resources?: boolean
    requestedUserInfoClaims?: boolean
    scopes?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }, ExtArgs["result"]["oauthConsent"]>

  export type oauthConsentSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    clientId?: boolean
    userId?: boolean
    referenceId?: boolean
    resources?: boolean
    requestedUserInfoClaims?: boolean
    scopes?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }, ExtArgs["result"]["oauthConsent"]>

  export type oauthConsentSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    clientId?: boolean
    userId?: boolean
    referenceId?: boolean
    resources?: boolean
    requestedUserInfoClaims?: boolean
    scopes?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }, ExtArgs["result"]["oauthConsent"]>

  export type oauthConsentSelectScalar = {
    id?: boolean
    clientId?: boolean
    userId?: boolean
    referenceId?: boolean
    resources?: boolean
    requestedUserInfoClaims?: boolean
    scopes?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }

  export type oauthConsentOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "clientId" | "userId" | "referenceId" | "resources" | "requestedUserInfoClaims" | "scopes" | "createdAt" | "updatedAt", ExtArgs["result"]["oauthConsent"]>

  export type $oauthConsentPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "oauthConsent"
    objects: {}
    scalars: $Extensions.GetPayloadResult<{
      id: string
      clientId: string
      userId: string | null
      referenceId: string | null
      resources: string[]
      requestedUserInfoClaims: string[]
      scopes: string[]
      createdAt: Date
      updatedAt: Date
    }, ExtArgs["result"]["oauthConsent"]>
    composites: {}
  }

  type oauthConsentGetPayload<S extends boolean | null | undefined | oauthConsentDefaultArgs> = $Result.GetResult<Prisma.$oauthConsentPayload, S>

  type oauthConsentCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<oauthConsentFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: OauthConsentCountAggregateInputType | true
    }

  export interface oauthConsentDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['oauthConsent'], meta: { name: 'oauthConsent' } }
    /**
     * Find zero or one OauthConsent that matches the filter.
     * @param {oauthConsentFindUniqueArgs} args - Arguments to find a OauthConsent
     * @example
     * // Get one OauthConsent
     * const oauthConsent = await prisma.oauthConsent.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends oauthConsentFindUniqueArgs>(args: SelectSubset<T, oauthConsentFindUniqueArgs<ExtArgs>>): Prisma__oauthConsentClient<$Result.GetResult<Prisma.$oauthConsentPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one OauthConsent that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {oauthConsentFindUniqueOrThrowArgs} args - Arguments to find a OauthConsent
     * @example
     * // Get one OauthConsent
     * const oauthConsent = await prisma.oauthConsent.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends oauthConsentFindUniqueOrThrowArgs>(args: SelectSubset<T, oauthConsentFindUniqueOrThrowArgs<ExtArgs>>): Prisma__oauthConsentClient<$Result.GetResult<Prisma.$oauthConsentPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first OauthConsent that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {oauthConsentFindFirstArgs} args - Arguments to find a OauthConsent
     * @example
     * // Get one OauthConsent
     * const oauthConsent = await prisma.oauthConsent.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends oauthConsentFindFirstArgs>(args?: SelectSubset<T, oauthConsentFindFirstArgs<ExtArgs>>): Prisma__oauthConsentClient<$Result.GetResult<Prisma.$oauthConsentPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first OauthConsent that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {oauthConsentFindFirstOrThrowArgs} args - Arguments to find a OauthConsent
     * @example
     * // Get one OauthConsent
     * const oauthConsent = await prisma.oauthConsent.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends oauthConsentFindFirstOrThrowArgs>(args?: SelectSubset<T, oauthConsentFindFirstOrThrowArgs<ExtArgs>>): Prisma__oauthConsentClient<$Result.GetResult<Prisma.$oauthConsentPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more OauthConsents that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {oauthConsentFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all OauthConsents
     * const oauthConsents = await prisma.oauthConsent.findMany()
     * 
     * // Get first 10 OauthConsents
     * const oauthConsents = await prisma.oauthConsent.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const oauthConsentWithIdOnly = await prisma.oauthConsent.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends oauthConsentFindManyArgs>(args?: SelectSubset<T, oauthConsentFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$oauthConsentPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a OauthConsent.
     * @param {oauthConsentCreateArgs} args - Arguments to create a OauthConsent.
     * @example
     * // Create one OauthConsent
     * const OauthConsent = await prisma.oauthConsent.create({
     *   data: {
     *     // ... data to create a OauthConsent
     *   }
     * })
     * 
     */
    create<T extends oauthConsentCreateArgs>(args: SelectSubset<T, oauthConsentCreateArgs<ExtArgs>>): Prisma__oauthConsentClient<$Result.GetResult<Prisma.$oauthConsentPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many OauthConsents.
     * @param {oauthConsentCreateManyArgs} args - Arguments to create many OauthConsents.
     * @example
     * // Create many OauthConsents
     * const oauthConsent = await prisma.oauthConsent.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends oauthConsentCreateManyArgs>(args?: SelectSubset<T, oauthConsentCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many OauthConsents and returns the data saved in the database.
     * @param {oauthConsentCreateManyAndReturnArgs} args - Arguments to create many OauthConsents.
     * @example
     * // Create many OauthConsents
     * const oauthConsent = await prisma.oauthConsent.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many OauthConsents and only return the `id`
     * const oauthConsentWithIdOnly = await prisma.oauthConsent.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends oauthConsentCreateManyAndReturnArgs>(args?: SelectSubset<T, oauthConsentCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$oauthConsentPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a OauthConsent.
     * @param {oauthConsentDeleteArgs} args - Arguments to delete one OauthConsent.
     * @example
     * // Delete one OauthConsent
     * const OauthConsent = await prisma.oauthConsent.delete({
     *   where: {
     *     // ... filter to delete one OauthConsent
     *   }
     * })
     * 
     */
    delete<T extends oauthConsentDeleteArgs>(args: SelectSubset<T, oauthConsentDeleteArgs<ExtArgs>>): Prisma__oauthConsentClient<$Result.GetResult<Prisma.$oauthConsentPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one OauthConsent.
     * @param {oauthConsentUpdateArgs} args - Arguments to update one OauthConsent.
     * @example
     * // Update one OauthConsent
     * const oauthConsent = await prisma.oauthConsent.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends oauthConsentUpdateArgs>(args: SelectSubset<T, oauthConsentUpdateArgs<ExtArgs>>): Prisma__oauthConsentClient<$Result.GetResult<Prisma.$oauthConsentPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more OauthConsents.
     * @param {oauthConsentDeleteManyArgs} args - Arguments to filter OauthConsents to delete.
     * @example
     * // Delete a few OauthConsents
     * const { count } = await prisma.oauthConsent.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends oauthConsentDeleteManyArgs>(args?: SelectSubset<T, oauthConsentDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more OauthConsents.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {oauthConsentUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many OauthConsents
     * const oauthConsent = await prisma.oauthConsent.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends oauthConsentUpdateManyArgs>(args: SelectSubset<T, oauthConsentUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more OauthConsents and returns the data updated in the database.
     * @param {oauthConsentUpdateManyAndReturnArgs} args - Arguments to update many OauthConsents.
     * @example
     * // Update many OauthConsents
     * const oauthConsent = await prisma.oauthConsent.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more OauthConsents and only return the `id`
     * const oauthConsentWithIdOnly = await prisma.oauthConsent.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends oauthConsentUpdateManyAndReturnArgs>(args: SelectSubset<T, oauthConsentUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$oauthConsentPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one OauthConsent.
     * @param {oauthConsentUpsertArgs} args - Arguments to update or create a OauthConsent.
     * @example
     * // Update or create a OauthConsent
     * const oauthConsent = await prisma.oauthConsent.upsert({
     *   create: {
     *     // ... data to create a OauthConsent
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the OauthConsent we want to update
     *   }
     * })
     */
    upsert<T extends oauthConsentUpsertArgs>(args: SelectSubset<T, oauthConsentUpsertArgs<ExtArgs>>): Prisma__oauthConsentClient<$Result.GetResult<Prisma.$oauthConsentPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of OauthConsents.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {oauthConsentCountArgs} args - Arguments to filter OauthConsents to count.
     * @example
     * // Count the number of OauthConsents
     * const count = await prisma.oauthConsent.count({
     *   where: {
     *     // ... the filter for the OauthConsents we want to count
     *   }
     * })
    **/
    count<T extends oauthConsentCountArgs>(
      args?: Subset<T, oauthConsentCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], OauthConsentCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a OauthConsent.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {OauthConsentAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends OauthConsentAggregateArgs>(args: Subset<T, OauthConsentAggregateArgs>): Prisma.PrismaPromise<GetOauthConsentAggregateType<T>>

    /**
     * Group by OauthConsent.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {oauthConsentGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends oauthConsentGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: oauthConsentGroupByArgs['orderBy'] }
        : { orderBy?: oauthConsentGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, oauthConsentGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetOauthConsentGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the oauthConsent model
   */
  readonly fields: oauthConsentFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for oauthConsent.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__oauthConsentClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the oauthConsent model
   */
  interface oauthConsentFieldRefs {
    readonly id: FieldRef<"oauthConsent", 'String'>
    readonly clientId: FieldRef<"oauthConsent", 'String'>
    readonly userId: FieldRef<"oauthConsent", 'String'>
    readonly referenceId: FieldRef<"oauthConsent", 'String'>
    readonly resources: FieldRef<"oauthConsent", 'String[]'>
    readonly requestedUserInfoClaims: FieldRef<"oauthConsent", 'String[]'>
    readonly scopes: FieldRef<"oauthConsent", 'String[]'>
    readonly createdAt: FieldRef<"oauthConsent", 'DateTime'>
    readonly updatedAt: FieldRef<"oauthConsent", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * oauthConsent findUnique
   */
  export type oauthConsentFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthConsent
     */
    select?: oauthConsentSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthConsent
     */
    omit?: oauthConsentOmit<ExtArgs> | null
    /**
     * Filter, which oauthConsent to fetch.
     */
    where: oauthConsentWhereUniqueInput
  }

  /**
   * oauthConsent findUniqueOrThrow
   */
  export type oauthConsentFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthConsent
     */
    select?: oauthConsentSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthConsent
     */
    omit?: oauthConsentOmit<ExtArgs> | null
    /**
     * Filter, which oauthConsent to fetch.
     */
    where: oauthConsentWhereUniqueInput
  }

  /**
   * oauthConsent findFirst
   */
  export type oauthConsentFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthConsent
     */
    select?: oauthConsentSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthConsent
     */
    omit?: oauthConsentOmit<ExtArgs> | null
    /**
     * Filter, which oauthConsent to fetch.
     */
    where?: oauthConsentWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of oauthConsents to fetch.
     */
    orderBy?: oauthConsentOrderByWithRelationInput | oauthConsentOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for oauthConsents.
     */
    cursor?: oauthConsentWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` oauthConsents from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` oauthConsents.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of oauthConsents.
     */
    distinct?: OauthConsentScalarFieldEnum | OauthConsentScalarFieldEnum[]
  }

  /**
   * oauthConsent findFirstOrThrow
   */
  export type oauthConsentFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthConsent
     */
    select?: oauthConsentSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthConsent
     */
    omit?: oauthConsentOmit<ExtArgs> | null
    /**
     * Filter, which oauthConsent to fetch.
     */
    where?: oauthConsentWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of oauthConsents to fetch.
     */
    orderBy?: oauthConsentOrderByWithRelationInput | oauthConsentOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for oauthConsents.
     */
    cursor?: oauthConsentWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` oauthConsents from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` oauthConsents.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of oauthConsents.
     */
    distinct?: OauthConsentScalarFieldEnum | OauthConsentScalarFieldEnum[]
  }

  /**
   * oauthConsent findMany
   */
  export type oauthConsentFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthConsent
     */
    select?: oauthConsentSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthConsent
     */
    omit?: oauthConsentOmit<ExtArgs> | null
    /**
     * Filter, which oauthConsents to fetch.
     */
    where?: oauthConsentWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of oauthConsents to fetch.
     */
    orderBy?: oauthConsentOrderByWithRelationInput | oauthConsentOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing oauthConsents.
     */
    cursor?: oauthConsentWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` oauthConsents from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` oauthConsents.
     */
    skip?: number
    distinct?: OauthConsentScalarFieldEnum | OauthConsentScalarFieldEnum[]
  }

  /**
   * oauthConsent create
   */
  export type oauthConsentCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthConsent
     */
    select?: oauthConsentSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthConsent
     */
    omit?: oauthConsentOmit<ExtArgs> | null
    /**
     * The data needed to create a oauthConsent.
     */
    data: XOR<oauthConsentCreateInput, oauthConsentUncheckedCreateInput>
  }

  /**
   * oauthConsent createMany
   */
  export type oauthConsentCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many oauthConsents.
     */
    data: oauthConsentCreateManyInput | oauthConsentCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * oauthConsent createManyAndReturn
   */
  export type oauthConsentCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthConsent
     */
    select?: oauthConsentSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the oauthConsent
     */
    omit?: oauthConsentOmit<ExtArgs> | null
    /**
     * The data used to create many oauthConsents.
     */
    data: oauthConsentCreateManyInput | oauthConsentCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * oauthConsent update
   */
  export type oauthConsentUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthConsent
     */
    select?: oauthConsentSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthConsent
     */
    omit?: oauthConsentOmit<ExtArgs> | null
    /**
     * The data needed to update a oauthConsent.
     */
    data: XOR<oauthConsentUpdateInput, oauthConsentUncheckedUpdateInput>
    /**
     * Choose, which oauthConsent to update.
     */
    where: oauthConsentWhereUniqueInput
  }

  /**
   * oauthConsent updateMany
   */
  export type oauthConsentUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update oauthConsents.
     */
    data: XOR<oauthConsentUpdateManyMutationInput, oauthConsentUncheckedUpdateManyInput>
    /**
     * Filter which oauthConsents to update
     */
    where?: oauthConsentWhereInput
    /**
     * Limit how many oauthConsents to update.
     */
    limit?: number
  }

  /**
   * oauthConsent updateManyAndReturn
   */
  export type oauthConsentUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthConsent
     */
    select?: oauthConsentSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the oauthConsent
     */
    omit?: oauthConsentOmit<ExtArgs> | null
    /**
     * The data used to update oauthConsents.
     */
    data: XOR<oauthConsentUpdateManyMutationInput, oauthConsentUncheckedUpdateManyInput>
    /**
     * Filter which oauthConsents to update
     */
    where?: oauthConsentWhereInput
    /**
     * Limit how many oauthConsents to update.
     */
    limit?: number
  }

  /**
   * oauthConsent upsert
   */
  export type oauthConsentUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthConsent
     */
    select?: oauthConsentSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthConsent
     */
    omit?: oauthConsentOmit<ExtArgs> | null
    /**
     * The filter to search for the oauthConsent to update in case it exists.
     */
    where: oauthConsentWhereUniqueInput
    /**
     * In case the oauthConsent found by the `where` argument doesn't exist, create a new oauthConsent with this data.
     */
    create: XOR<oauthConsentCreateInput, oauthConsentUncheckedCreateInput>
    /**
     * In case the oauthConsent was found with the provided `where` argument, update it with this data.
     */
    update: XOR<oauthConsentUpdateInput, oauthConsentUncheckedUpdateInput>
  }

  /**
   * oauthConsent delete
   */
  export type oauthConsentDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthConsent
     */
    select?: oauthConsentSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthConsent
     */
    omit?: oauthConsentOmit<ExtArgs> | null
    /**
     * Filter which oauthConsent to delete.
     */
    where: oauthConsentWhereUniqueInput
  }

  /**
   * oauthConsent deleteMany
   */
  export type oauthConsentDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which oauthConsents to delete
     */
    where?: oauthConsentWhereInput
    /**
     * Limit how many oauthConsents to delete.
     */
    limit?: number
  }

  /**
   * oauthConsent without action
   */
  export type oauthConsentDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthConsent
     */
    select?: oauthConsentSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthConsent
     */
    omit?: oauthConsentOmit<ExtArgs> | null
  }


  /**
   * Model oauthClientAssertion
   */

  export type AggregateOauthClientAssertion = {
    _count: OauthClientAssertionCountAggregateOutputType | null
    _min: OauthClientAssertionMinAggregateOutputType | null
    _max: OauthClientAssertionMaxAggregateOutputType | null
  }

  export type OauthClientAssertionMinAggregateOutputType = {
    id: string | null
    expiresAt: Date | null
  }

  export type OauthClientAssertionMaxAggregateOutputType = {
    id: string | null
    expiresAt: Date | null
  }

  export type OauthClientAssertionCountAggregateOutputType = {
    id: number
    expiresAt: number
    _all: number
  }


  export type OauthClientAssertionMinAggregateInputType = {
    id?: true
    expiresAt?: true
  }

  export type OauthClientAssertionMaxAggregateInputType = {
    id?: true
    expiresAt?: true
  }

  export type OauthClientAssertionCountAggregateInputType = {
    id?: true
    expiresAt?: true
    _all?: true
  }

  export type OauthClientAssertionAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which oauthClientAssertion to aggregate.
     */
    where?: oauthClientAssertionWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of oauthClientAssertions to fetch.
     */
    orderBy?: oauthClientAssertionOrderByWithRelationInput | oauthClientAssertionOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: oauthClientAssertionWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` oauthClientAssertions from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` oauthClientAssertions.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned oauthClientAssertions
    **/
    _count?: true | OauthClientAssertionCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: OauthClientAssertionMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: OauthClientAssertionMaxAggregateInputType
  }

  export type GetOauthClientAssertionAggregateType<T extends OauthClientAssertionAggregateArgs> = {
        [P in keyof T & keyof AggregateOauthClientAssertion]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateOauthClientAssertion[P]>
      : GetScalarType<T[P], AggregateOauthClientAssertion[P]>
  }




  export type oauthClientAssertionGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: oauthClientAssertionWhereInput
    orderBy?: oauthClientAssertionOrderByWithAggregationInput | oauthClientAssertionOrderByWithAggregationInput[]
    by: OauthClientAssertionScalarFieldEnum[] | OauthClientAssertionScalarFieldEnum
    having?: oauthClientAssertionScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: OauthClientAssertionCountAggregateInputType | true
    _min?: OauthClientAssertionMinAggregateInputType
    _max?: OauthClientAssertionMaxAggregateInputType
  }

  export type OauthClientAssertionGroupByOutputType = {
    id: string
    expiresAt: Date
    _count: OauthClientAssertionCountAggregateOutputType | null
    _min: OauthClientAssertionMinAggregateOutputType | null
    _max: OauthClientAssertionMaxAggregateOutputType | null
  }

  type GetOauthClientAssertionGroupByPayload<T extends oauthClientAssertionGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<OauthClientAssertionGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof OauthClientAssertionGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], OauthClientAssertionGroupByOutputType[P]>
            : GetScalarType<T[P], OauthClientAssertionGroupByOutputType[P]>
        }
      >
    >


  export type oauthClientAssertionSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    expiresAt?: boolean
  }, ExtArgs["result"]["oauthClientAssertion"]>

  export type oauthClientAssertionSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    expiresAt?: boolean
  }, ExtArgs["result"]["oauthClientAssertion"]>

  export type oauthClientAssertionSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    expiresAt?: boolean
  }, ExtArgs["result"]["oauthClientAssertion"]>

  export type oauthClientAssertionSelectScalar = {
    id?: boolean
    expiresAt?: boolean
  }

  export type oauthClientAssertionOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "expiresAt", ExtArgs["result"]["oauthClientAssertion"]>

  export type $oauthClientAssertionPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "oauthClientAssertion"
    objects: {}
    scalars: $Extensions.GetPayloadResult<{
      id: string
      expiresAt: Date
    }, ExtArgs["result"]["oauthClientAssertion"]>
    composites: {}
  }

  type oauthClientAssertionGetPayload<S extends boolean | null | undefined | oauthClientAssertionDefaultArgs> = $Result.GetResult<Prisma.$oauthClientAssertionPayload, S>

  type oauthClientAssertionCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<oauthClientAssertionFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: OauthClientAssertionCountAggregateInputType | true
    }

  export interface oauthClientAssertionDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['oauthClientAssertion'], meta: { name: 'oauthClientAssertion' } }
    /**
     * Find zero or one OauthClientAssertion that matches the filter.
     * @param {oauthClientAssertionFindUniqueArgs} args - Arguments to find a OauthClientAssertion
     * @example
     * // Get one OauthClientAssertion
     * const oauthClientAssertion = await prisma.oauthClientAssertion.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends oauthClientAssertionFindUniqueArgs>(args: SelectSubset<T, oauthClientAssertionFindUniqueArgs<ExtArgs>>): Prisma__oauthClientAssertionClient<$Result.GetResult<Prisma.$oauthClientAssertionPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one OauthClientAssertion that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {oauthClientAssertionFindUniqueOrThrowArgs} args - Arguments to find a OauthClientAssertion
     * @example
     * // Get one OauthClientAssertion
     * const oauthClientAssertion = await prisma.oauthClientAssertion.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends oauthClientAssertionFindUniqueOrThrowArgs>(args: SelectSubset<T, oauthClientAssertionFindUniqueOrThrowArgs<ExtArgs>>): Prisma__oauthClientAssertionClient<$Result.GetResult<Prisma.$oauthClientAssertionPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first OauthClientAssertion that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {oauthClientAssertionFindFirstArgs} args - Arguments to find a OauthClientAssertion
     * @example
     * // Get one OauthClientAssertion
     * const oauthClientAssertion = await prisma.oauthClientAssertion.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends oauthClientAssertionFindFirstArgs>(args?: SelectSubset<T, oauthClientAssertionFindFirstArgs<ExtArgs>>): Prisma__oauthClientAssertionClient<$Result.GetResult<Prisma.$oauthClientAssertionPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first OauthClientAssertion that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {oauthClientAssertionFindFirstOrThrowArgs} args - Arguments to find a OauthClientAssertion
     * @example
     * // Get one OauthClientAssertion
     * const oauthClientAssertion = await prisma.oauthClientAssertion.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends oauthClientAssertionFindFirstOrThrowArgs>(args?: SelectSubset<T, oauthClientAssertionFindFirstOrThrowArgs<ExtArgs>>): Prisma__oauthClientAssertionClient<$Result.GetResult<Prisma.$oauthClientAssertionPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more OauthClientAssertions that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {oauthClientAssertionFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all OauthClientAssertions
     * const oauthClientAssertions = await prisma.oauthClientAssertion.findMany()
     * 
     * // Get first 10 OauthClientAssertions
     * const oauthClientAssertions = await prisma.oauthClientAssertion.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const oauthClientAssertionWithIdOnly = await prisma.oauthClientAssertion.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends oauthClientAssertionFindManyArgs>(args?: SelectSubset<T, oauthClientAssertionFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$oauthClientAssertionPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a OauthClientAssertion.
     * @param {oauthClientAssertionCreateArgs} args - Arguments to create a OauthClientAssertion.
     * @example
     * // Create one OauthClientAssertion
     * const OauthClientAssertion = await prisma.oauthClientAssertion.create({
     *   data: {
     *     // ... data to create a OauthClientAssertion
     *   }
     * })
     * 
     */
    create<T extends oauthClientAssertionCreateArgs>(args: SelectSubset<T, oauthClientAssertionCreateArgs<ExtArgs>>): Prisma__oauthClientAssertionClient<$Result.GetResult<Prisma.$oauthClientAssertionPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many OauthClientAssertions.
     * @param {oauthClientAssertionCreateManyArgs} args - Arguments to create many OauthClientAssertions.
     * @example
     * // Create many OauthClientAssertions
     * const oauthClientAssertion = await prisma.oauthClientAssertion.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends oauthClientAssertionCreateManyArgs>(args?: SelectSubset<T, oauthClientAssertionCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many OauthClientAssertions and returns the data saved in the database.
     * @param {oauthClientAssertionCreateManyAndReturnArgs} args - Arguments to create many OauthClientAssertions.
     * @example
     * // Create many OauthClientAssertions
     * const oauthClientAssertion = await prisma.oauthClientAssertion.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many OauthClientAssertions and only return the `id`
     * const oauthClientAssertionWithIdOnly = await prisma.oauthClientAssertion.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends oauthClientAssertionCreateManyAndReturnArgs>(args?: SelectSubset<T, oauthClientAssertionCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$oauthClientAssertionPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a OauthClientAssertion.
     * @param {oauthClientAssertionDeleteArgs} args - Arguments to delete one OauthClientAssertion.
     * @example
     * // Delete one OauthClientAssertion
     * const OauthClientAssertion = await prisma.oauthClientAssertion.delete({
     *   where: {
     *     // ... filter to delete one OauthClientAssertion
     *   }
     * })
     * 
     */
    delete<T extends oauthClientAssertionDeleteArgs>(args: SelectSubset<T, oauthClientAssertionDeleteArgs<ExtArgs>>): Prisma__oauthClientAssertionClient<$Result.GetResult<Prisma.$oauthClientAssertionPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one OauthClientAssertion.
     * @param {oauthClientAssertionUpdateArgs} args - Arguments to update one OauthClientAssertion.
     * @example
     * // Update one OauthClientAssertion
     * const oauthClientAssertion = await prisma.oauthClientAssertion.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends oauthClientAssertionUpdateArgs>(args: SelectSubset<T, oauthClientAssertionUpdateArgs<ExtArgs>>): Prisma__oauthClientAssertionClient<$Result.GetResult<Prisma.$oauthClientAssertionPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more OauthClientAssertions.
     * @param {oauthClientAssertionDeleteManyArgs} args - Arguments to filter OauthClientAssertions to delete.
     * @example
     * // Delete a few OauthClientAssertions
     * const { count } = await prisma.oauthClientAssertion.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends oauthClientAssertionDeleteManyArgs>(args?: SelectSubset<T, oauthClientAssertionDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more OauthClientAssertions.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {oauthClientAssertionUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many OauthClientAssertions
     * const oauthClientAssertion = await prisma.oauthClientAssertion.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends oauthClientAssertionUpdateManyArgs>(args: SelectSubset<T, oauthClientAssertionUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more OauthClientAssertions and returns the data updated in the database.
     * @param {oauthClientAssertionUpdateManyAndReturnArgs} args - Arguments to update many OauthClientAssertions.
     * @example
     * // Update many OauthClientAssertions
     * const oauthClientAssertion = await prisma.oauthClientAssertion.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more OauthClientAssertions and only return the `id`
     * const oauthClientAssertionWithIdOnly = await prisma.oauthClientAssertion.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends oauthClientAssertionUpdateManyAndReturnArgs>(args: SelectSubset<T, oauthClientAssertionUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$oauthClientAssertionPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one OauthClientAssertion.
     * @param {oauthClientAssertionUpsertArgs} args - Arguments to update or create a OauthClientAssertion.
     * @example
     * // Update or create a OauthClientAssertion
     * const oauthClientAssertion = await prisma.oauthClientAssertion.upsert({
     *   create: {
     *     // ... data to create a OauthClientAssertion
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the OauthClientAssertion we want to update
     *   }
     * })
     */
    upsert<T extends oauthClientAssertionUpsertArgs>(args: SelectSubset<T, oauthClientAssertionUpsertArgs<ExtArgs>>): Prisma__oauthClientAssertionClient<$Result.GetResult<Prisma.$oauthClientAssertionPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of OauthClientAssertions.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {oauthClientAssertionCountArgs} args - Arguments to filter OauthClientAssertions to count.
     * @example
     * // Count the number of OauthClientAssertions
     * const count = await prisma.oauthClientAssertion.count({
     *   where: {
     *     // ... the filter for the OauthClientAssertions we want to count
     *   }
     * })
    **/
    count<T extends oauthClientAssertionCountArgs>(
      args?: Subset<T, oauthClientAssertionCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], OauthClientAssertionCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a OauthClientAssertion.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {OauthClientAssertionAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends OauthClientAssertionAggregateArgs>(args: Subset<T, OauthClientAssertionAggregateArgs>): Prisma.PrismaPromise<GetOauthClientAssertionAggregateType<T>>

    /**
     * Group by OauthClientAssertion.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {oauthClientAssertionGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends oauthClientAssertionGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: oauthClientAssertionGroupByArgs['orderBy'] }
        : { orderBy?: oauthClientAssertionGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, oauthClientAssertionGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetOauthClientAssertionGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the oauthClientAssertion model
   */
  readonly fields: oauthClientAssertionFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for oauthClientAssertion.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__oauthClientAssertionClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the oauthClientAssertion model
   */
  interface oauthClientAssertionFieldRefs {
    readonly id: FieldRef<"oauthClientAssertion", 'String'>
    readonly expiresAt: FieldRef<"oauthClientAssertion", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * oauthClientAssertion findUnique
   */
  export type oauthClientAssertionFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthClientAssertion
     */
    select?: oauthClientAssertionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthClientAssertion
     */
    omit?: oauthClientAssertionOmit<ExtArgs> | null
    /**
     * Filter, which oauthClientAssertion to fetch.
     */
    where: oauthClientAssertionWhereUniqueInput
  }

  /**
   * oauthClientAssertion findUniqueOrThrow
   */
  export type oauthClientAssertionFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthClientAssertion
     */
    select?: oauthClientAssertionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthClientAssertion
     */
    omit?: oauthClientAssertionOmit<ExtArgs> | null
    /**
     * Filter, which oauthClientAssertion to fetch.
     */
    where: oauthClientAssertionWhereUniqueInput
  }

  /**
   * oauthClientAssertion findFirst
   */
  export type oauthClientAssertionFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthClientAssertion
     */
    select?: oauthClientAssertionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthClientAssertion
     */
    omit?: oauthClientAssertionOmit<ExtArgs> | null
    /**
     * Filter, which oauthClientAssertion to fetch.
     */
    where?: oauthClientAssertionWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of oauthClientAssertions to fetch.
     */
    orderBy?: oauthClientAssertionOrderByWithRelationInput | oauthClientAssertionOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for oauthClientAssertions.
     */
    cursor?: oauthClientAssertionWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` oauthClientAssertions from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` oauthClientAssertions.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of oauthClientAssertions.
     */
    distinct?: OauthClientAssertionScalarFieldEnum | OauthClientAssertionScalarFieldEnum[]
  }

  /**
   * oauthClientAssertion findFirstOrThrow
   */
  export type oauthClientAssertionFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthClientAssertion
     */
    select?: oauthClientAssertionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthClientAssertion
     */
    omit?: oauthClientAssertionOmit<ExtArgs> | null
    /**
     * Filter, which oauthClientAssertion to fetch.
     */
    where?: oauthClientAssertionWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of oauthClientAssertions to fetch.
     */
    orderBy?: oauthClientAssertionOrderByWithRelationInput | oauthClientAssertionOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for oauthClientAssertions.
     */
    cursor?: oauthClientAssertionWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` oauthClientAssertions from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` oauthClientAssertions.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of oauthClientAssertions.
     */
    distinct?: OauthClientAssertionScalarFieldEnum | OauthClientAssertionScalarFieldEnum[]
  }

  /**
   * oauthClientAssertion findMany
   */
  export type oauthClientAssertionFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthClientAssertion
     */
    select?: oauthClientAssertionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthClientAssertion
     */
    omit?: oauthClientAssertionOmit<ExtArgs> | null
    /**
     * Filter, which oauthClientAssertions to fetch.
     */
    where?: oauthClientAssertionWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of oauthClientAssertions to fetch.
     */
    orderBy?: oauthClientAssertionOrderByWithRelationInput | oauthClientAssertionOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing oauthClientAssertions.
     */
    cursor?: oauthClientAssertionWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` oauthClientAssertions from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` oauthClientAssertions.
     */
    skip?: number
    distinct?: OauthClientAssertionScalarFieldEnum | OauthClientAssertionScalarFieldEnum[]
  }

  /**
   * oauthClientAssertion create
   */
  export type oauthClientAssertionCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthClientAssertion
     */
    select?: oauthClientAssertionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthClientAssertion
     */
    omit?: oauthClientAssertionOmit<ExtArgs> | null
    /**
     * The data needed to create a oauthClientAssertion.
     */
    data: XOR<oauthClientAssertionCreateInput, oauthClientAssertionUncheckedCreateInput>
  }

  /**
   * oauthClientAssertion createMany
   */
  export type oauthClientAssertionCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many oauthClientAssertions.
     */
    data: oauthClientAssertionCreateManyInput | oauthClientAssertionCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * oauthClientAssertion createManyAndReturn
   */
  export type oauthClientAssertionCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthClientAssertion
     */
    select?: oauthClientAssertionSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the oauthClientAssertion
     */
    omit?: oauthClientAssertionOmit<ExtArgs> | null
    /**
     * The data used to create many oauthClientAssertions.
     */
    data: oauthClientAssertionCreateManyInput | oauthClientAssertionCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * oauthClientAssertion update
   */
  export type oauthClientAssertionUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthClientAssertion
     */
    select?: oauthClientAssertionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthClientAssertion
     */
    omit?: oauthClientAssertionOmit<ExtArgs> | null
    /**
     * The data needed to update a oauthClientAssertion.
     */
    data: XOR<oauthClientAssertionUpdateInput, oauthClientAssertionUncheckedUpdateInput>
    /**
     * Choose, which oauthClientAssertion to update.
     */
    where: oauthClientAssertionWhereUniqueInput
  }

  /**
   * oauthClientAssertion updateMany
   */
  export type oauthClientAssertionUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update oauthClientAssertions.
     */
    data: XOR<oauthClientAssertionUpdateManyMutationInput, oauthClientAssertionUncheckedUpdateManyInput>
    /**
     * Filter which oauthClientAssertions to update
     */
    where?: oauthClientAssertionWhereInput
    /**
     * Limit how many oauthClientAssertions to update.
     */
    limit?: number
  }

  /**
   * oauthClientAssertion updateManyAndReturn
   */
  export type oauthClientAssertionUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthClientAssertion
     */
    select?: oauthClientAssertionSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the oauthClientAssertion
     */
    omit?: oauthClientAssertionOmit<ExtArgs> | null
    /**
     * The data used to update oauthClientAssertions.
     */
    data: XOR<oauthClientAssertionUpdateManyMutationInput, oauthClientAssertionUncheckedUpdateManyInput>
    /**
     * Filter which oauthClientAssertions to update
     */
    where?: oauthClientAssertionWhereInput
    /**
     * Limit how many oauthClientAssertions to update.
     */
    limit?: number
  }

  /**
   * oauthClientAssertion upsert
   */
  export type oauthClientAssertionUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthClientAssertion
     */
    select?: oauthClientAssertionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthClientAssertion
     */
    omit?: oauthClientAssertionOmit<ExtArgs> | null
    /**
     * The filter to search for the oauthClientAssertion to update in case it exists.
     */
    where: oauthClientAssertionWhereUniqueInput
    /**
     * In case the oauthClientAssertion found by the `where` argument doesn't exist, create a new oauthClientAssertion with this data.
     */
    create: XOR<oauthClientAssertionCreateInput, oauthClientAssertionUncheckedCreateInput>
    /**
     * In case the oauthClientAssertion was found with the provided `where` argument, update it with this data.
     */
    update: XOR<oauthClientAssertionUpdateInput, oauthClientAssertionUncheckedUpdateInput>
  }

  /**
   * oauthClientAssertion delete
   */
  export type oauthClientAssertionDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthClientAssertion
     */
    select?: oauthClientAssertionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthClientAssertion
     */
    omit?: oauthClientAssertionOmit<ExtArgs> | null
    /**
     * Filter which oauthClientAssertion to delete.
     */
    where: oauthClientAssertionWhereUniqueInput
  }

  /**
   * oauthClientAssertion deleteMany
   */
  export type oauthClientAssertionDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which oauthClientAssertions to delete
     */
    where?: oauthClientAssertionWhereInput
    /**
     * Limit how many oauthClientAssertions to delete.
     */
    limit?: number
  }

  /**
   * oauthClientAssertion without action
   */
  export type oauthClientAssertionDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the oauthClientAssertion
     */
    select?: oauthClientAssertionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the oauthClientAssertion
     */
    omit?: oauthClientAssertionOmit<ExtArgs> | null
  }


  /**
   * Enums
   */

  export const TransactionIsolationLevel: {
    ReadUncommitted: 'ReadUncommitted',
    ReadCommitted: 'ReadCommitted',
    RepeatableRead: 'RepeatableRead',
    Serializable: 'Serializable'
  };

  export type TransactionIsolationLevel = (typeof TransactionIsolationLevel)[keyof typeof TransactionIsolationLevel]


  export const UserScalarFieldEnum: {
    id: 'id',
    name: 'name',
    email: 'email',
    emailVerified: 'emailVerified',
    image: 'image',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt'
  };

  export type UserScalarFieldEnum = (typeof UserScalarFieldEnum)[keyof typeof UserScalarFieldEnum]


  export const SessionScalarFieldEnum: {
    id: 'id',
    expiresAt: 'expiresAt',
    token: 'token',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt',
    ipAddress: 'ipAddress',
    userAgent: 'userAgent',
    userId: 'userId'
  };

  export type SessionScalarFieldEnum = (typeof SessionScalarFieldEnum)[keyof typeof SessionScalarFieldEnum]


  export const AccountScalarFieldEnum: {
    id: 'id',
    accountId: 'accountId',
    providerId: 'providerId',
    userId: 'userId',
    accessToken: 'accessToken',
    refreshToken: 'refreshToken',
    idToken: 'idToken',
    accessTokenExpiresAt: 'accessTokenExpiresAt',
    refreshTokenExpiresAt: 'refreshTokenExpiresAt',
    scope: 'scope',
    password: 'password',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt'
  };

  export type AccountScalarFieldEnum = (typeof AccountScalarFieldEnum)[keyof typeof AccountScalarFieldEnum]


  export const VerificationScalarFieldEnum: {
    id: 'id',
    identifier: 'identifier',
    value: 'value',
    expiresAt: 'expiresAt',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt'
  };

  export type VerificationScalarFieldEnum = (typeof VerificationScalarFieldEnum)[keyof typeof VerificationScalarFieldEnum]


  export const JwksScalarFieldEnum: {
    id: 'id',
    publicKey: 'publicKey',
    privateKey: 'privateKey',
    createdAt: 'createdAt',
    expiresAt: 'expiresAt',
    alg: 'alg',
    crv: 'crv'
  };

  export type JwksScalarFieldEnum = (typeof JwksScalarFieldEnum)[keyof typeof JwksScalarFieldEnum]


  export const OauthClientScalarFieldEnum: {
    id: 'id',
    clientId: 'clientId',
    clientSecret: 'clientSecret',
    clientDiscoveryId: 'clientDiscoveryId',
    disabled: 'disabled',
    skipConsent: 'skipConsent',
    enableEndSession: 'enableEndSession',
    subjectType: 'subjectType',
    scopes: 'scopes',
    clientCredentialsScopes: 'clientCredentialsScopes',
    userId: 'userId',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt',
    name: 'name',
    uri: 'uri',
    icon: 'icon',
    contacts: 'contacts',
    tos: 'tos',
    policy: 'policy',
    softwareId: 'softwareId',
    softwareVersion: 'softwareVersion',
    softwareStatement: 'softwareStatement',
    redirectUris: 'redirectUris',
    postLogoutRedirectUris: 'postLogoutRedirectUris',
    backchannelLogoutUri: 'backchannelLogoutUri',
    backchannelLogoutSessionRequired: 'backchannelLogoutSessionRequired',
    tokenEndpointAuthMethod: 'tokenEndpointAuthMethod',
    applicationType: 'applicationType',
    jwks: 'jwks',
    jwksUri: 'jwksUri',
    grantTypes: 'grantTypes',
    responseTypes: 'responseTypes',
    requirePKCE: 'requirePKCE',
    dpopBoundAccessTokens: 'dpopBoundAccessTokens',
    referenceId: 'referenceId',
    metadata: 'metadata'
  };

  export type OauthClientScalarFieldEnum = (typeof OauthClientScalarFieldEnum)[keyof typeof OauthClientScalarFieldEnum]


  export const OauthResourceScalarFieldEnum: {
    id: 'id',
    identifier: 'identifier',
    name: 'name',
    accessTokenTtl: 'accessTokenTtl',
    refreshTokenTtl: 'refreshTokenTtl',
    signingAlgorithm: 'signingAlgorithm',
    signingKeyId: 'signingKeyId',
    allowedScopes: 'allowedScopes',
    customClaims: 'customClaims',
    dpopBoundAccessTokensRequired: 'dpopBoundAccessTokensRequired',
    disabled: 'disabled',
    policyVersion: 'policyVersion',
    metadata: 'metadata',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt'
  };

  export type OauthResourceScalarFieldEnum = (typeof OauthResourceScalarFieldEnum)[keyof typeof OauthResourceScalarFieldEnum]


  export const OauthClientResourceScalarFieldEnum: {
    id: 'id',
    clientId: 'clientId',
    resourceId: 'resourceId',
    metadata: 'metadata',
    createdAt: 'createdAt'
  };

  export type OauthClientResourceScalarFieldEnum = (typeof OauthClientResourceScalarFieldEnum)[keyof typeof OauthClientResourceScalarFieldEnum]


  export const OauthRefreshTokenScalarFieldEnum: {
    id: 'id',
    token: 'token',
    clientId: 'clientId',
    sessionId: 'sessionId',
    userId: 'userId',
    referenceId: 'referenceId',
    authorizationCodeId: 'authorizationCodeId',
    resources: 'resources',
    requestedUserInfoClaims: 'requestedUserInfoClaims',
    expiresAt: 'expiresAt',
    createdAt: 'createdAt',
    revoked: 'revoked',
    rotatedAt: 'rotatedAt',
    rotationReplayResponse: 'rotationReplayResponse',
    rotationReplayExpiresAt: 'rotationReplayExpiresAt',
    authTime: 'authTime',
    confirmation: 'confirmation',
    scopes: 'scopes'
  };

  export type OauthRefreshTokenScalarFieldEnum = (typeof OauthRefreshTokenScalarFieldEnum)[keyof typeof OauthRefreshTokenScalarFieldEnum]


  export const OauthAccessTokenScalarFieldEnum: {
    id: 'id',
    token: 'token',
    clientId: 'clientId',
    sessionId: 'sessionId',
    userId: 'userId',
    referenceId: 'referenceId',
    authorizationCodeId: 'authorizationCodeId',
    resources: 'resources',
    requestedUserInfoClaims: 'requestedUserInfoClaims',
    refreshId: 'refreshId',
    expiresAt: 'expiresAt',
    createdAt: 'createdAt',
    revoked: 'revoked',
    confirmation: 'confirmation',
    scopes: 'scopes'
  };

  export type OauthAccessTokenScalarFieldEnum = (typeof OauthAccessTokenScalarFieldEnum)[keyof typeof OauthAccessTokenScalarFieldEnum]


  export const OauthConsentScalarFieldEnum: {
    id: 'id',
    clientId: 'clientId',
    userId: 'userId',
    referenceId: 'referenceId',
    resources: 'resources',
    requestedUserInfoClaims: 'requestedUserInfoClaims',
    scopes: 'scopes',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt'
  };

  export type OauthConsentScalarFieldEnum = (typeof OauthConsentScalarFieldEnum)[keyof typeof OauthConsentScalarFieldEnum]


  export const OauthClientAssertionScalarFieldEnum: {
    id: 'id',
    expiresAt: 'expiresAt'
  };

  export type OauthClientAssertionScalarFieldEnum = (typeof OauthClientAssertionScalarFieldEnum)[keyof typeof OauthClientAssertionScalarFieldEnum]


  export const SortOrder: {
    asc: 'asc',
    desc: 'desc'
  };

  export type SortOrder = (typeof SortOrder)[keyof typeof SortOrder]


  export const NullableJsonNullValueInput: {
    DbNull: typeof DbNull,
    JsonNull: typeof JsonNull
  };

  export type NullableJsonNullValueInput = (typeof NullableJsonNullValueInput)[keyof typeof NullableJsonNullValueInput]


  export const QueryMode: {
    default: 'default',
    insensitive: 'insensitive'
  };

  export type QueryMode = (typeof QueryMode)[keyof typeof QueryMode]


  export const NullsOrder: {
    first: 'first',
    last: 'last'
  };

  export type NullsOrder = (typeof NullsOrder)[keyof typeof NullsOrder]


  export const JsonNullValueFilter: {
    DbNull: typeof DbNull,
    JsonNull: typeof JsonNull,
    AnyNull: typeof AnyNull
  };

  export type JsonNullValueFilter = (typeof JsonNullValueFilter)[keyof typeof JsonNullValueFilter]


  /**
   * Field references
   */


  /**
   * Reference to a field of type 'String'
   */
  export type StringFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'String'>
    


  /**
   * Reference to a field of type 'String[]'
   */
  export type ListStringFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'String[]'>
    


  /**
   * Reference to a field of type 'Boolean'
   */
  export type BooleanFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Boolean'>
    


  /**
   * Reference to a field of type 'DateTime'
   */
  export type DateTimeFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'DateTime'>
    


  /**
   * Reference to a field of type 'DateTime[]'
   */
  export type ListDateTimeFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'DateTime[]'>
    


  /**
   * Reference to a field of type 'Json'
   */
  export type JsonFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Json'>
    


  /**
   * Reference to a field of type 'QueryMode'
   */
  export type EnumQueryModeFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'QueryMode'>
    


  /**
   * Reference to a field of type 'Int'
   */
  export type IntFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Int'>
    


  /**
   * Reference to a field of type 'Int[]'
   */
  export type ListIntFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Int[]'>
    


  /**
   * Reference to a field of type 'Float'
   */
  export type FloatFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Float'>
    


  /**
   * Reference to a field of type 'Float[]'
   */
  export type ListFloatFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Float[]'>
    
  /**
   * Deep Input Types
   */


  export type UserWhereInput = {
    AND?: UserWhereInput | UserWhereInput[]
    OR?: UserWhereInput[]
    NOT?: UserWhereInput | UserWhereInput[]
    id?: StringFilter<"User"> | string
    name?: StringFilter<"User"> | string
    email?: StringFilter<"User"> | string
    emailVerified?: BoolFilter<"User"> | boolean
    image?: StringNullableFilter<"User"> | string | null
    createdAt?: DateTimeFilter<"User"> | Date | string
    updatedAt?: DateTimeFilter<"User"> | Date | string
    sessions?: SessionListRelationFilter
    accounts?: AccountListRelationFilter
  }

  export type UserOrderByWithRelationInput = {
    id?: SortOrder
    name?: SortOrder
    email?: SortOrder
    emailVerified?: SortOrder
    image?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    sessions?: SessionOrderByRelationAggregateInput
    accounts?: AccountOrderByRelationAggregateInput
  }

  export type UserWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    email?: string
    AND?: UserWhereInput | UserWhereInput[]
    OR?: UserWhereInput[]
    NOT?: UserWhereInput | UserWhereInput[]
    name?: StringFilter<"User"> | string
    emailVerified?: BoolFilter<"User"> | boolean
    image?: StringNullableFilter<"User"> | string | null
    createdAt?: DateTimeFilter<"User"> | Date | string
    updatedAt?: DateTimeFilter<"User"> | Date | string
    sessions?: SessionListRelationFilter
    accounts?: AccountListRelationFilter
  }, "id" | "email">

  export type UserOrderByWithAggregationInput = {
    id?: SortOrder
    name?: SortOrder
    email?: SortOrder
    emailVerified?: SortOrder
    image?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    _count?: UserCountOrderByAggregateInput
    _max?: UserMaxOrderByAggregateInput
    _min?: UserMinOrderByAggregateInput
  }

  export type UserScalarWhereWithAggregatesInput = {
    AND?: UserScalarWhereWithAggregatesInput | UserScalarWhereWithAggregatesInput[]
    OR?: UserScalarWhereWithAggregatesInput[]
    NOT?: UserScalarWhereWithAggregatesInput | UserScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"User"> | string
    name?: StringWithAggregatesFilter<"User"> | string
    email?: StringWithAggregatesFilter<"User"> | string
    emailVerified?: BoolWithAggregatesFilter<"User"> | boolean
    image?: StringNullableWithAggregatesFilter<"User"> | string | null
    createdAt?: DateTimeWithAggregatesFilter<"User"> | Date | string
    updatedAt?: DateTimeWithAggregatesFilter<"User"> | Date | string
  }

  export type SessionWhereInput = {
    AND?: SessionWhereInput | SessionWhereInput[]
    OR?: SessionWhereInput[]
    NOT?: SessionWhereInput | SessionWhereInput[]
    id?: StringFilter<"Session"> | string
    expiresAt?: DateTimeFilter<"Session"> | Date | string
    token?: StringFilter<"Session"> | string
    createdAt?: DateTimeFilter<"Session"> | Date | string
    updatedAt?: DateTimeFilter<"Session"> | Date | string
    ipAddress?: StringNullableFilter<"Session"> | string | null
    userAgent?: StringNullableFilter<"Session"> | string | null
    userId?: StringFilter<"Session"> | string
    user?: XOR<UserScalarRelationFilter, UserWhereInput>
  }

  export type SessionOrderByWithRelationInput = {
    id?: SortOrder
    expiresAt?: SortOrder
    token?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    ipAddress?: SortOrderInput | SortOrder
    userAgent?: SortOrderInput | SortOrder
    userId?: SortOrder
    user?: UserOrderByWithRelationInput
  }

  export type SessionWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    token?: string
    AND?: SessionWhereInput | SessionWhereInput[]
    OR?: SessionWhereInput[]
    NOT?: SessionWhereInput | SessionWhereInput[]
    expiresAt?: DateTimeFilter<"Session"> | Date | string
    createdAt?: DateTimeFilter<"Session"> | Date | string
    updatedAt?: DateTimeFilter<"Session"> | Date | string
    ipAddress?: StringNullableFilter<"Session"> | string | null
    userAgent?: StringNullableFilter<"Session"> | string | null
    userId?: StringFilter<"Session"> | string
    user?: XOR<UserScalarRelationFilter, UserWhereInput>
  }, "id" | "token">

  export type SessionOrderByWithAggregationInput = {
    id?: SortOrder
    expiresAt?: SortOrder
    token?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    ipAddress?: SortOrderInput | SortOrder
    userAgent?: SortOrderInput | SortOrder
    userId?: SortOrder
    _count?: SessionCountOrderByAggregateInput
    _max?: SessionMaxOrderByAggregateInput
    _min?: SessionMinOrderByAggregateInput
  }

  export type SessionScalarWhereWithAggregatesInput = {
    AND?: SessionScalarWhereWithAggregatesInput | SessionScalarWhereWithAggregatesInput[]
    OR?: SessionScalarWhereWithAggregatesInput[]
    NOT?: SessionScalarWhereWithAggregatesInput | SessionScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"Session"> | string
    expiresAt?: DateTimeWithAggregatesFilter<"Session"> | Date | string
    token?: StringWithAggregatesFilter<"Session"> | string
    createdAt?: DateTimeWithAggregatesFilter<"Session"> | Date | string
    updatedAt?: DateTimeWithAggregatesFilter<"Session"> | Date | string
    ipAddress?: StringNullableWithAggregatesFilter<"Session"> | string | null
    userAgent?: StringNullableWithAggregatesFilter<"Session"> | string | null
    userId?: StringWithAggregatesFilter<"Session"> | string
  }

  export type AccountWhereInput = {
    AND?: AccountWhereInput | AccountWhereInput[]
    OR?: AccountWhereInput[]
    NOT?: AccountWhereInput | AccountWhereInput[]
    id?: StringFilter<"Account"> | string
    accountId?: StringFilter<"Account"> | string
    providerId?: StringFilter<"Account"> | string
    userId?: StringFilter<"Account"> | string
    accessToken?: StringNullableFilter<"Account"> | string | null
    refreshToken?: StringNullableFilter<"Account"> | string | null
    idToken?: StringNullableFilter<"Account"> | string | null
    accessTokenExpiresAt?: DateTimeNullableFilter<"Account"> | Date | string | null
    refreshTokenExpiresAt?: DateTimeNullableFilter<"Account"> | Date | string | null
    scope?: StringNullableFilter<"Account"> | string | null
    password?: StringNullableFilter<"Account"> | string | null
    createdAt?: DateTimeFilter<"Account"> | Date | string
    updatedAt?: DateTimeFilter<"Account"> | Date | string
    user?: XOR<UserScalarRelationFilter, UserWhereInput>
  }

  export type AccountOrderByWithRelationInput = {
    id?: SortOrder
    accountId?: SortOrder
    providerId?: SortOrder
    userId?: SortOrder
    accessToken?: SortOrderInput | SortOrder
    refreshToken?: SortOrderInput | SortOrder
    idToken?: SortOrderInput | SortOrder
    accessTokenExpiresAt?: SortOrderInput | SortOrder
    refreshTokenExpiresAt?: SortOrderInput | SortOrder
    scope?: SortOrderInput | SortOrder
    password?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    user?: UserOrderByWithRelationInput
  }

  export type AccountWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    AND?: AccountWhereInput | AccountWhereInput[]
    OR?: AccountWhereInput[]
    NOT?: AccountWhereInput | AccountWhereInput[]
    accountId?: StringFilter<"Account"> | string
    providerId?: StringFilter<"Account"> | string
    userId?: StringFilter<"Account"> | string
    accessToken?: StringNullableFilter<"Account"> | string | null
    refreshToken?: StringNullableFilter<"Account"> | string | null
    idToken?: StringNullableFilter<"Account"> | string | null
    accessTokenExpiresAt?: DateTimeNullableFilter<"Account"> | Date | string | null
    refreshTokenExpiresAt?: DateTimeNullableFilter<"Account"> | Date | string | null
    scope?: StringNullableFilter<"Account"> | string | null
    password?: StringNullableFilter<"Account"> | string | null
    createdAt?: DateTimeFilter<"Account"> | Date | string
    updatedAt?: DateTimeFilter<"Account"> | Date | string
    user?: XOR<UserScalarRelationFilter, UserWhereInput>
  }, "id">

  export type AccountOrderByWithAggregationInput = {
    id?: SortOrder
    accountId?: SortOrder
    providerId?: SortOrder
    userId?: SortOrder
    accessToken?: SortOrderInput | SortOrder
    refreshToken?: SortOrderInput | SortOrder
    idToken?: SortOrderInput | SortOrder
    accessTokenExpiresAt?: SortOrderInput | SortOrder
    refreshTokenExpiresAt?: SortOrderInput | SortOrder
    scope?: SortOrderInput | SortOrder
    password?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    _count?: AccountCountOrderByAggregateInput
    _max?: AccountMaxOrderByAggregateInput
    _min?: AccountMinOrderByAggregateInput
  }

  export type AccountScalarWhereWithAggregatesInput = {
    AND?: AccountScalarWhereWithAggregatesInput | AccountScalarWhereWithAggregatesInput[]
    OR?: AccountScalarWhereWithAggregatesInput[]
    NOT?: AccountScalarWhereWithAggregatesInput | AccountScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"Account"> | string
    accountId?: StringWithAggregatesFilter<"Account"> | string
    providerId?: StringWithAggregatesFilter<"Account"> | string
    userId?: StringWithAggregatesFilter<"Account"> | string
    accessToken?: StringNullableWithAggregatesFilter<"Account"> | string | null
    refreshToken?: StringNullableWithAggregatesFilter<"Account"> | string | null
    idToken?: StringNullableWithAggregatesFilter<"Account"> | string | null
    accessTokenExpiresAt?: DateTimeNullableWithAggregatesFilter<"Account"> | Date | string | null
    refreshTokenExpiresAt?: DateTimeNullableWithAggregatesFilter<"Account"> | Date | string | null
    scope?: StringNullableWithAggregatesFilter<"Account"> | string | null
    password?: StringNullableWithAggregatesFilter<"Account"> | string | null
    createdAt?: DateTimeWithAggregatesFilter<"Account"> | Date | string
    updatedAt?: DateTimeWithAggregatesFilter<"Account"> | Date | string
  }

  export type VerificationWhereInput = {
    AND?: VerificationWhereInput | VerificationWhereInput[]
    OR?: VerificationWhereInput[]
    NOT?: VerificationWhereInput | VerificationWhereInput[]
    id?: StringFilter<"Verification"> | string
    identifier?: StringFilter<"Verification"> | string
    value?: StringFilter<"Verification"> | string
    expiresAt?: DateTimeFilter<"Verification"> | Date | string
    createdAt?: DateTimeFilter<"Verification"> | Date | string
    updatedAt?: DateTimeFilter<"Verification"> | Date | string
  }

  export type VerificationOrderByWithRelationInput = {
    id?: SortOrder
    identifier?: SortOrder
    value?: SortOrder
    expiresAt?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type VerificationWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    AND?: VerificationWhereInput | VerificationWhereInput[]
    OR?: VerificationWhereInput[]
    NOT?: VerificationWhereInput | VerificationWhereInput[]
    identifier?: StringFilter<"Verification"> | string
    value?: StringFilter<"Verification"> | string
    expiresAt?: DateTimeFilter<"Verification"> | Date | string
    createdAt?: DateTimeFilter<"Verification"> | Date | string
    updatedAt?: DateTimeFilter<"Verification"> | Date | string
  }, "id">

  export type VerificationOrderByWithAggregationInput = {
    id?: SortOrder
    identifier?: SortOrder
    value?: SortOrder
    expiresAt?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    _count?: VerificationCountOrderByAggregateInput
    _max?: VerificationMaxOrderByAggregateInput
    _min?: VerificationMinOrderByAggregateInput
  }

  export type VerificationScalarWhereWithAggregatesInput = {
    AND?: VerificationScalarWhereWithAggregatesInput | VerificationScalarWhereWithAggregatesInput[]
    OR?: VerificationScalarWhereWithAggregatesInput[]
    NOT?: VerificationScalarWhereWithAggregatesInput | VerificationScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"Verification"> | string
    identifier?: StringWithAggregatesFilter<"Verification"> | string
    value?: StringWithAggregatesFilter<"Verification"> | string
    expiresAt?: DateTimeWithAggregatesFilter<"Verification"> | Date | string
    createdAt?: DateTimeWithAggregatesFilter<"Verification"> | Date | string
    updatedAt?: DateTimeWithAggregatesFilter<"Verification"> | Date | string
  }

  export type jwksWhereInput = {
    AND?: jwksWhereInput | jwksWhereInput[]
    OR?: jwksWhereInput[]
    NOT?: jwksWhereInput | jwksWhereInput[]
    id?: StringFilter<"jwks"> | string
    publicKey?: StringFilter<"jwks"> | string
    privateKey?: StringFilter<"jwks"> | string
    createdAt?: DateTimeFilter<"jwks"> | Date | string
    expiresAt?: DateTimeNullableFilter<"jwks"> | Date | string | null
    alg?: StringNullableFilter<"jwks"> | string | null
    crv?: StringNullableFilter<"jwks"> | string | null
  }

  export type jwksOrderByWithRelationInput = {
    id?: SortOrder
    publicKey?: SortOrder
    privateKey?: SortOrder
    createdAt?: SortOrder
    expiresAt?: SortOrderInput | SortOrder
    alg?: SortOrderInput | SortOrder
    crv?: SortOrderInput | SortOrder
  }

  export type jwksWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    AND?: jwksWhereInput | jwksWhereInput[]
    OR?: jwksWhereInput[]
    NOT?: jwksWhereInput | jwksWhereInput[]
    publicKey?: StringFilter<"jwks"> | string
    privateKey?: StringFilter<"jwks"> | string
    createdAt?: DateTimeFilter<"jwks"> | Date | string
    expiresAt?: DateTimeNullableFilter<"jwks"> | Date | string | null
    alg?: StringNullableFilter<"jwks"> | string | null
    crv?: StringNullableFilter<"jwks"> | string | null
  }, "id">

  export type jwksOrderByWithAggregationInput = {
    id?: SortOrder
    publicKey?: SortOrder
    privateKey?: SortOrder
    createdAt?: SortOrder
    expiresAt?: SortOrderInput | SortOrder
    alg?: SortOrderInput | SortOrder
    crv?: SortOrderInput | SortOrder
    _count?: jwksCountOrderByAggregateInput
    _max?: jwksMaxOrderByAggregateInput
    _min?: jwksMinOrderByAggregateInput
  }

  export type jwksScalarWhereWithAggregatesInput = {
    AND?: jwksScalarWhereWithAggregatesInput | jwksScalarWhereWithAggregatesInput[]
    OR?: jwksScalarWhereWithAggregatesInput[]
    NOT?: jwksScalarWhereWithAggregatesInput | jwksScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"jwks"> | string
    publicKey?: StringWithAggregatesFilter<"jwks"> | string
    privateKey?: StringWithAggregatesFilter<"jwks"> | string
    createdAt?: DateTimeWithAggregatesFilter<"jwks"> | Date | string
    expiresAt?: DateTimeNullableWithAggregatesFilter<"jwks"> | Date | string | null
    alg?: StringNullableWithAggregatesFilter<"jwks"> | string | null
    crv?: StringNullableWithAggregatesFilter<"jwks"> | string | null
  }

  export type oauthClientWhereInput = {
    AND?: oauthClientWhereInput | oauthClientWhereInput[]
    OR?: oauthClientWhereInput[]
    NOT?: oauthClientWhereInput | oauthClientWhereInput[]
    id?: StringFilter<"oauthClient"> | string
    clientId?: StringFilter<"oauthClient"> | string
    clientSecret?: StringNullableFilter<"oauthClient"> | string | null
    clientDiscoveryId?: StringNullableFilter<"oauthClient"> | string | null
    disabled?: BoolNullableFilter<"oauthClient"> | boolean | null
    skipConsent?: BoolNullableFilter<"oauthClient"> | boolean | null
    enableEndSession?: BoolNullableFilter<"oauthClient"> | boolean | null
    subjectType?: StringNullableFilter<"oauthClient"> | string | null
    scopes?: StringNullableListFilter<"oauthClient">
    clientCredentialsScopes?: StringNullableListFilter<"oauthClient">
    userId?: StringNullableFilter<"oauthClient"> | string | null
    createdAt?: DateTimeFilter<"oauthClient"> | Date | string
    updatedAt?: DateTimeFilter<"oauthClient"> | Date | string
    name?: StringNullableFilter<"oauthClient"> | string | null
    uri?: StringNullableFilter<"oauthClient"> | string | null
    icon?: StringNullableFilter<"oauthClient"> | string | null
    contacts?: StringNullableListFilter<"oauthClient">
    tos?: StringNullableFilter<"oauthClient"> | string | null
    policy?: StringNullableFilter<"oauthClient"> | string | null
    softwareId?: StringNullableFilter<"oauthClient"> | string | null
    softwareVersion?: StringNullableFilter<"oauthClient"> | string | null
    softwareStatement?: StringNullableFilter<"oauthClient"> | string | null
    redirectUris?: StringNullableListFilter<"oauthClient">
    postLogoutRedirectUris?: StringNullableListFilter<"oauthClient">
    backchannelLogoutUri?: StringNullableFilter<"oauthClient"> | string | null
    backchannelLogoutSessionRequired?: BoolNullableFilter<"oauthClient"> | boolean | null
    tokenEndpointAuthMethod?: StringNullableFilter<"oauthClient"> | string | null
    applicationType?: StringNullableFilter<"oauthClient"> | string | null
    jwks?: StringNullableFilter<"oauthClient"> | string | null
    jwksUri?: StringNullableFilter<"oauthClient"> | string | null
    grantTypes?: StringNullableListFilter<"oauthClient">
    responseTypes?: StringNullableListFilter<"oauthClient">
    requirePKCE?: BoolNullableFilter<"oauthClient"> | boolean | null
    dpopBoundAccessTokens?: BoolNullableFilter<"oauthClient"> | boolean | null
    referenceId?: StringNullableFilter<"oauthClient"> | string | null
    metadata?: JsonNullableFilter<"oauthClient">
  }

  export type oauthClientOrderByWithRelationInput = {
    id?: SortOrder
    clientId?: SortOrder
    clientSecret?: SortOrderInput | SortOrder
    clientDiscoveryId?: SortOrderInput | SortOrder
    disabled?: SortOrderInput | SortOrder
    skipConsent?: SortOrderInput | SortOrder
    enableEndSession?: SortOrderInput | SortOrder
    subjectType?: SortOrderInput | SortOrder
    scopes?: SortOrder
    clientCredentialsScopes?: SortOrder
    userId?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    name?: SortOrderInput | SortOrder
    uri?: SortOrderInput | SortOrder
    icon?: SortOrderInput | SortOrder
    contacts?: SortOrder
    tos?: SortOrderInput | SortOrder
    policy?: SortOrderInput | SortOrder
    softwareId?: SortOrderInput | SortOrder
    softwareVersion?: SortOrderInput | SortOrder
    softwareStatement?: SortOrderInput | SortOrder
    redirectUris?: SortOrder
    postLogoutRedirectUris?: SortOrder
    backchannelLogoutUri?: SortOrderInput | SortOrder
    backchannelLogoutSessionRequired?: SortOrderInput | SortOrder
    tokenEndpointAuthMethod?: SortOrderInput | SortOrder
    applicationType?: SortOrderInput | SortOrder
    jwks?: SortOrderInput | SortOrder
    jwksUri?: SortOrderInput | SortOrder
    grantTypes?: SortOrder
    responseTypes?: SortOrder
    requirePKCE?: SortOrderInput | SortOrder
    dpopBoundAccessTokens?: SortOrderInput | SortOrder
    referenceId?: SortOrderInput | SortOrder
    metadata?: SortOrderInput | SortOrder
  }

  export type oauthClientWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    clientId?: string
    AND?: oauthClientWhereInput | oauthClientWhereInput[]
    OR?: oauthClientWhereInput[]
    NOT?: oauthClientWhereInput | oauthClientWhereInput[]
    clientSecret?: StringNullableFilter<"oauthClient"> | string | null
    clientDiscoveryId?: StringNullableFilter<"oauthClient"> | string | null
    disabled?: BoolNullableFilter<"oauthClient"> | boolean | null
    skipConsent?: BoolNullableFilter<"oauthClient"> | boolean | null
    enableEndSession?: BoolNullableFilter<"oauthClient"> | boolean | null
    subjectType?: StringNullableFilter<"oauthClient"> | string | null
    scopes?: StringNullableListFilter<"oauthClient">
    clientCredentialsScopes?: StringNullableListFilter<"oauthClient">
    userId?: StringNullableFilter<"oauthClient"> | string | null
    createdAt?: DateTimeFilter<"oauthClient"> | Date | string
    updatedAt?: DateTimeFilter<"oauthClient"> | Date | string
    name?: StringNullableFilter<"oauthClient"> | string | null
    uri?: StringNullableFilter<"oauthClient"> | string | null
    icon?: StringNullableFilter<"oauthClient"> | string | null
    contacts?: StringNullableListFilter<"oauthClient">
    tos?: StringNullableFilter<"oauthClient"> | string | null
    policy?: StringNullableFilter<"oauthClient"> | string | null
    softwareId?: StringNullableFilter<"oauthClient"> | string | null
    softwareVersion?: StringNullableFilter<"oauthClient"> | string | null
    softwareStatement?: StringNullableFilter<"oauthClient"> | string | null
    redirectUris?: StringNullableListFilter<"oauthClient">
    postLogoutRedirectUris?: StringNullableListFilter<"oauthClient">
    backchannelLogoutUri?: StringNullableFilter<"oauthClient"> | string | null
    backchannelLogoutSessionRequired?: BoolNullableFilter<"oauthClient"> | boolean | null
    tokenEndpointAuthMethod?: StringNullableFilter<"oauthClient"> | string | null
    applicationType?: StringNullableFilter<"oauthClient"> | string | null
    jwks?: StringNullableFilter<"oauthClient"> | string | null
    jwksUri?: StringNullableFilter<"oauthClient"> | string | null
    grantTypes?: StringNullableListFilter<"oauthClient">
    responseTypes?: StringNullableListFilter<"oauthClient">
    requirePKCE?: BoolNullableFilter<"oauthClient"> | boolean | null
    dpopBoundAccessTokens?: BoolNullableFilter<"oauthClient"> | boolean | null
    referenceId?: StringNullableFilter<"oauthClient"> | string | null
    metadata?: JsonNullableFilter<"oauthClient">
  }, "id" | "clientId">

  export type oauthClientOrderByWithAggregationInput = {
    id?: SortOrder
    clientId?: SortOrder
    clientSecret?: SortOrderInput | SortOrder
    clientDiscoveryId?: SortOrderInput | SortOrder
    disabled?: SortOrderInput | SortOrder
    skipConsent?: SortOrderInput | SortOrder
    enableEndSession?: SortOrderInput | SortOrder
    subjectType?: SortOrderInput | SortOrder
    scopes?: SortOrder
    clientCredentialsScopes?: SortOrder
    userId?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    name?: SortOrderInput | SortOrder
    uri?: SortOrderInput | SortOrder
    icon?: SortOrderInput | SortOrder
    contacts?: SortOrder
    tos?: SortOrderInput | SortOrder
    policy?: SortOrderInput | SortOrder
    softwareId?: SortOrderInput | SortOrder
    softwareVersion?: SortOrderInput | SortOrder
    softwareStatement?: SortOrderInput | SortOrder
    redirectUris?: SortOrder
    postLogoutRedirectUris?: SortOrder
    backchannelLogoutUri?: SortOrderInput | SortOrder
    backchannelLogoutSessionRequired?: SortOrderInput | SortOrder
    tokenEndpointAuthMethod?: SortOrderInput | SortOrder
    applicationType?: SortOrderInput | SortOrder
    jwks?: SortOrderInput | SortOrder
    jwksUri?: SortOrderInput | SortOrder
    grantTypes?: SortOrder
    responseTypes?: SortOrder
    requirePKCE?: SortOrderInput | SortOrder
    dpopBoundAccessTokens?: SortOrderInput | SortOrder
    referenceId?: SortOrderInput | SortOrder
    metadata?: SortOrderInput | SortOrder
    _count?: oauthClientCountOrderByAggregateInput
    _max?: oauthClientMaxOrderByAggregateInput
    _min?: oauthClientMinOrderByAggregateInput
  }

  export type oauthClientScalarWhereWithAggregatesInput = {
    AND?: oauthClientScalarWhereWithAggregatesInput | oauthClientScalarWhereWithAggregatesInput[]
    OR?: oauthClientScalarWhereWithAggregatesInput[]
    NOT?: oauthClientScalarWhereWithAggregatesInput | oauthClientScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"oauthClient"> | string
    clientId?: StringWithAggregatesFilter<"oauthClient"> | string
    clientSecret?: StringNullableWithAggregatesFilter<"oauthClient"> | string | null
    clientDiscoveryId?: StringNullableWithAggregatesFilter<"oauthClient"> | string | null
    disabled?: BoolNullableWithAggregatesFilter<"oauthClient"> | boolean | null
    skipConsent?: BoolNullableWithAggregatesFilter<"oauthClient"> | boolean | null
    enableEndSession?: BoolNullableWithAggregatesFilter<"oauthClient"> | boolean | null
    subjectType?: StringNullableWithAggregatesFilter<"oauthClient"> | string | null
    scopes?: StringNullableListFilter<"oauthClient">
    clientCredentialsScopes?: StringNullableListFilter<"oauthClient">
    userId?: StringNullableWithAggregatesFilter<"oauthClient"> | string | null
    createdAt?: DateTimeWithAggregatesFilter<"oauthClient"> | Date | string
    updatedAt?: DateTimeWithAggregatesFilter<"oauthClient"> | Date | string
    name?: StringNullableWithAggregatesFilter<"oauthClient"> | string | null
    uri?: StringNullableWithAggregatesFilter<"oauthClient"> | string | null
    icon?: StringNullableWithAggregatesFilter<"oauthClient"> | string | null
    contacts?: StringNullableListFilter<"oauthClient">
    tos?: StringNullableWithAggregatesFilter<"oauthClient"> | string | null
    policy?: StringNullableWithAggregatesFilter<"oauthClient"> | string | null
    softwareId?: StringNullableWithAggregatesFilter<"oauthClient"> | string | null
    softwareVersion?: StringNullableWithAggregatesFilter<"oauthClient"> | string | null
    softwareStatement?: StringNullableWithAggregatesFilter<"oauthClient"> | string | null
    redirectUris?: StringNullableListFilter<"oauthClient">
    postLogoutRedirectUris?: StringNullableListFilter<"oauthClient">
    backchannelLogoutUri?: StringNullableWithAggregatesFilter<"oauthClient"> | string | null
    backchannelLogoutSessionRequired?: BoolNullableWithAggregatesFilter<"oauthClient"> | boolean | null
    tokenEndpointAuthMethod?: StringNullableWithAggregatesFilter<"oauthClient"> | string | null
    applicationType?: StringNullableWithAggregatesFilter<"oauthClient"> | string | null
    jwks?: StringNullableWithAggregatesFilter<"oauthClient"> | string | null
    jwksUri?: StringNullableWithAggregatesFilter<"oauthClient"> | string | null
    grantTypes?: StringNullableListFilter<"oauthClient">
    responseTypes?: StringNullableListFilter<"oauthClient">
    requirePKCE?: BoolNullableWithAggregatesFilter<"oauthClient"> | boolean | null
    dpopBoundAccessTokens?: BoolNullableWithAggregatesFilter<"oauthClient"> | boolean | null
    referenceId?: StringNullableWithAggregatesFilter<"oauthClient"> | string | null
    metadata?: JsonNullableWithAggregatesFilter<"oauthClient">
  }

  export type oauthResourceWhereInput = {
    AND?: oauthResourceWhereInput | oauthResourceWhereInput[]
    OR?: oauthResourceWhereInput[]
    NOT?: oauthResourceWhereInput | oauthResourceWhereInput[]
    id?: StringFilter<"oauthResource"> | string
    identifier?: StringFilter<"oauthResource"> | string
    name?: StringFilter<"oauthResource"> | string
    accessTokenTtl?: IntNullableFilter<"oauthResource"> | number | null
    refreshTokenTtl?: IntNullableFilter<"oauthResource"> | number | null
    signingAlgorithm?: StringNullableFilter<"oauthResource"> | string | null
    signingKeyId?: StringNullableFilter<"oauthResource"> | string | null
    allowedScopes?: StringNullableListFilter<"oauthResource">
    customClaims?: JsonNullableFilter<"oauthResource">
    dpopBoundAccessTokensRequired?: BoolNullableFilter<"oauthResource"> | boolean | null
    disabled?: BoolNullableFilter<"oauthResource"> | boolean | null
    policyVersion?: IntNullableFilter<"oauthResource"> | number | null
    metadata?: JsonNullableFilter<"oauthResource">
    createdAt?: DateTimeFilter<"oauthResource"> | Date | string
    updatedAt?: DateTimeFilter<"oauthResource"> | Date | string
  }

  export type oauthResourceOrderByWithRelationInput = {
    id?: SortOrder
    identifier?: SortOrder
    name?: SortOrder
    accessTokenTtl?: SortOrderInput | SortOrder
    refreshTokenTtl?: SortOrderInput | SortOrder
    signingAlgorithm?: SortOrderInput | SortOrder
    signingKeyId?: SortOrderInput | SortOrder
    allowedScopes?: SortOrder
    customClaims?: SortOrderInput | SortOrder
    dpopBoundAccessTokensRequired?: SortOrderInput | SortOrder
    disabled?: SortOrderInput | SortOrder
    policyVersion?: SortOrderInput | SortOrder
    metadata?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type oauthResourceWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    identifier?: string
    AND?: oauthResourceWhereInput | oauthResourceWhereInput[]
    OR?: oauthResourceWhereInput[]
    NOT?: oauthResourceWhereInput | oauthResourceWhereInput[]
    name?: StringFilter<"oauthResource"> | string
    accessTokenTtl?: IntNullableFilter<"oauthResource"> | number | null
    refreshTokenTtl?: IntNullableFilter<"oauthResource"> | number | null
    signingAlgorithm?: StringNullableFilter<"oauthResource"> | string | null
    signingKeyId?: StringNullableFilter<"oauthResource"> | string | null
    allowedScopes?: StringNullableListFilter<"oauthResource">
    customClaims?: JsonNullableFilter<"oauthResource">
    dpopBoundAccessTokensRequired?: BoolNullableFilter<"oauthResource"> | boolean | null
    disabled?: BoolNullableFilter<"oauthResource"> | boolean | null
    policyVersion?: IntNullableFilter<"oauthResource"> | number | null
    metadata?: JsonNullableFilter<"oauthResource">
    createdAt?: DateTimeFilter<"oauthResource"> | Date | string
    updatedAt?: DateTimeFilter<"oauthResource"> | Date | string
  }, "id" | "identifier">

  export type oauthResourceOrderByWithAggregationInput = {
    id?: SortOrder
    identifier?: SortOrder
    name?: SortOrder
    accessTokenTtl?: SortOrderInput | SortOrder
    refreshTokenTtl?: SortOrderInput | SortOrder
    signingAlgorithm?: SortOrderInput | SortOrder
    signingKeyId?: SortOrderInput | SortOrder
    allowedScopes?: SortOrder
    customClaims?: SortOrderInput | SortOrder
    dpopBoundAccessTokensRequired?: SortOrderInput | SortOrder
    disabled?: SortOrderInput | SortOrder
    policyVersion?: SortOrderInput | SortOrder
    metadata?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    _count?: oauthResourceCountOrderByAggregateInput
    _avg?: oauthResourceAvgOrderByAggregateInput
    _max?: oauthResourceMaxOrderByAggregateInput
    _min?: oauthResourceMinOrderByAggregateInput
    _sum?: oauthResourceSumOrderByAggregateInput
  }

  export type oauthResourceScalarWhereWithAggregatesInput = {
    AND?: oauthResourceScalarWhereWithAggregatesInput | oauthResourceScalarWhereWithAggregatesInput[]
    OR?: oauthResourceScalarWhereWithAggregatesInput[]
    NOT?: oauthResourceScalarWhereWithAggregatesInput | oauthResourceScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"oauthResource"> | string
    identifier?: StringWithAggregatesFilter<"oauthResource"> | string
    name?: StringWithAggregatesFilter<"oauthResource"> | string
    accessTokenTtl?: IntNullableWithAggregatesFilter<"oauthResource"> | number | null
    refreshTokenTtl?: IntNullableWithAggregatesFilter<"oauthResource"> | number | null
    signingAlgorithm?: StringNullableWithAggregatesFilter<"oauthResource"> | string | null
    signingKeyId?: StringNullableWithAggregatesFilter<"oauthResource"> | string | null
    allowedScopes?: StringNullableListFilter<"oauthResource">
    customClaims?: JsonNullableWithAggregatesFilter<"oauthResource">
    dpopBoundAccessTokensRequired?: BoolNullableWithAggregatesFilter<"oauthResource"> | boolean | null
    disabled?: BoolNullableWithAggregatesFilter<"oauthResource"> | boolean | null
    policyVersion?: IntNullableWithAggregatesFilter<"oauthResource"> | number | null
    metadata?: JsonNullableWithAggregatesFilter<"oauthResource">
    createdAt?: DateTimeWithAggregatesFilter<"oauthResource"> | Date | string
    updatedAt?: DateTimeWithAggregatesFilter<"oauthResource"> | Date | string
  }

  export type oauthClientResourceWhereInput = {
    AND?: oauthClientResourceWhereInput | oauthClientResourceWhereInput[]
    OR?: oauthClientResourceWhereInput[]
    NOT?: oauthClientResourceWhereInput | oauthClientResourceWhereInput[]
    id?: StringFilter<"oauthClientResource"> | string
    clientId?: StringFilter<"oauthClientResource"> | string
    resourceId?: StringFilter<"oauthClientResource"> | string
    metadata?: JsonNullableFilter<"oauthClientResource">
    createdAt?: DateTimeFilter<"oauthClientResource"> | Date | string
  }

  export type oauthClientResourceOrderByWithRelationInput = {
    id?: SortOrder
    clientId?: SortOrder
    resourceId?: SortOrder
    metadata?: SortOrderInput | SortOrder
    createdAt?: SortOrder
  }

  export type oauthClientResourceWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    clientId_resourceId?: oauthClientResourceClientIdResourceIdCompoundUniqueInput
    AND?: oauthClientResourceWhereInput | oauthClientResourceWhereInput[]
    OR?: oauthClientResourceWhereInput[]
    NOT?: oauthClientResourceWhereInput | oauthClientResourceWhereInput[]
    clientId?: StringFilter<"oauthClientResource"> | string
    resourceId?: StringFilter<"oauthClientResource"> | string
    metadata?: JsonNullableFilter<"oauthClientResource">
    createdAt?: DateTimeFilter<"oauthClientResource"> | Date | string
  }, "id" | "clientId_resourceId">

  export type oauthClientResourceOrderByWithAggregationInput = {
    id?: SortOrder
    clientId?: SortOrder
    resourceId?: SortOrder
    metadata?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    _count?: oauthClientResourceCountOrderByAggregateInput
    _max?: oauthClientResourceMaxOrderByAggregateInput
    _min?: oauthClientResourceMinOrderByAggregateInput
  }

  export type oauthClientResourceScalarWhereWithAggregatesInput = {
    AND?: oauthClientResourceScalarWhereWithAggregatesInput | oauthClientResourceScalarWhereWithAggregatesInput[]
    OR?: oauthClientResourceScalarWhereWithAggregatesInput[]
    NOT?: oauthClientResourceScalarWhereWithAggregatesInput | oauthClientResourceScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"oauthClientResource"> | string
    clientId?: StringWithAggregatesFilter<"oauthClientResource"> | string
    resourceId?: StringWithAggregatesFilter<"oauthClientResource"> | string
    metadata?: JsonNullableWithAggregatesFilter<"oauthClientResource">
    createdAt?: DateTimeWithAggregatesFilter<"oauthClientResource"> | Date | string
  }

  export type oauthRefreshTokenWhereInput = {
    AND?: oauthRefreshTokenWhereInput | oauthRefreshTokenWhereInput[]
    OR?: oauthRefreshTokenWhereInput[]
    NOT?: oauthRefreshTokenWhereInput | oauthRefreshTokenWhereInput[]
    id?: StringFilter<"oauthRefreshToken"> | string
    token?: StringFilter<"oauthRefreshToken"> | string
    clientId?: StringFilter<"oauthRefreshToken"> | string
    sessionId?: StringNullableFilter<"oauthRefreshToken"> | string | null
    userId?: StringFilter<"oauthRefreshToken"> | string
    referenceId?: StringNullableFilter<"oauthRefreshToken"> | string | null
    authorizationCodeId?: StringNullableFilter<"oauthRefreshToken"> | string | null
    resources?: StringNullableListFilter<"oauthRefreshToken">
    requestedUserInfoClaims?: StringNullableListFilter<"oauthRefreshToken">
    expiresAt?: DateTimeFilter<"oauthRefreshToken"> | Date | string
    createdAt?: DateTimeFilter<"oauthRefreshToken"> | Date | string
    revoked?: DateTimeNullableFilter<"oauthRefreshToken"> | Date | string | null
    rotatedAt?: DateTimeNullableFilter<"oauthRefreshToken"> | Date | string | null
    rotationReplayResponse?: StringNullableFilter<"oauthRefreshToken"> | string | null
    rotationReplayExpiresAt?: DateTimeNullableFilter<"oauthRefreshToken"> | Date | string | null
    authTime?: DateTimeNullableFilter<"oauthRefreshToken"> | Date | string | null
    confirmation?: JsonNullableFilter<"oauthRefreshToken">
    scopes?: StringNullableListFilter<"oauthRefreshToken">
  }

  export type oauthRefreshTokenOrderByWithRelationInput = {
    id?: SortOrder
    token?: SortOrder
    clientId?: SortOrder
    sessionId?: SortOrderInput | SortOrder
    userId?: SortOrder
    referenceId?: SortOrderInput | SortOrder
    authorizationCodeId?: SortOrderInput | SortOrder
    resources?: SortOrder
    requestedUserInfoClaims?: SortOrder
    expiresAt?: SortOrder
    createdAt?: SortOrder
    revoked?: SortOrderInput | SortOrder
    rotatedAt?: SortOrderInput | SortOrder
    rotationReplayResponse?: SortOrderInput | SortOrder
    rotationReplayExpiresAt?: SortOrderInput | SortOrder
    authTime?: SortOrderInput | SortOrder
    confirmation?: SortOrderInput | SortOrder
    scopes?: SortOrder
  }

  export type oauthRefreshTokenWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    token?: string
    AND?: oauthRefreshTokenWhereInput | oauthRefreshTokenWhereInput[]
    OR?: oauthRefreshTokenWhereInput[]
    NOT?: oauthRefreshTokenWhereInput | oauthRefreshTokenWhereInput[]
    clientId?: StringFilter<"oauthRefreshToken"> | string
    sessionId?: StringNullableFilter<"oauthRefreshToken"> | string | null
    userId?: StringFilter<"oauthRefreshToken"> | string
    referenceId?: StringNullableFilter<"oauthRefreshToken"> | string | null
    authorizationCodeId?: StringNullableFilter<"oauthRefreshToken"> | string | null
    resources?: StringNullableListFilter<"oauthRefreshToken">
    requestedUserInfoClaims?: StringNullableListFilter<"oauthRefreshToken">
    expiresAt?: DateTimeFilter<"oauthRefreshToken"> | Date | string
    createdAt?: DateTimeFilter<"oauthRefreshToken"> | Date | string
    revoked?: DateTimeNullableFilter<"oauthRefreshToken"> | Date | string | null
    rotatedAt?: DateTimeNullableFilter<"oauthRefreshToken"> | Date | string | null
    rotationReplayResponse?: StringNullableFilter<"oauthRefreshToken"> | string | null
    rotationReplayExpiresAt?: DateTimeNullableFilter<"oauthRefreshToken"> | Date | string | null
    authTime?: DateTimeNullableFilter<"oauthRefreshToken"> | Date | string | null
    confirmation?: JsonNullableFilter<"oauthRefreshToken">
    scopes?: StringNullableListFilter<"oauthRefreshToken">
  }, "id" | "token">

  export type oauthRefreshTokenOrderByWithAggregationInput = {
    id?: SortOrder
    token?: SortOrder
    clientId?: SortOrder
    sessionId?: SortOrderInput | SortOrder
    userId?: SortOrder
    referenceId?: SortOrderInput | SortOrder
    authorizationCodeId?: SortOrderInput | SortOrder
    resources?: SortOrder
    requestedUserInfoClaims?: SortOrder
    expiresAt?: SortOrder
    createdAt?: SortOrder
    revoked?: SortOrderInput | SortOrder
    rotatedAt?: SortOrderInput | SortOrder
    rotationReplayResponse?: SortOrderInput | SortOrder
    rotationReplayExpiresAt?: SortOrderInput | SortOrder
    authTime?: SortOrderInput | SortOrder
    confirmation?: SortOrderInput | SortOrder
    scopes?: SortOrder
    _count?: oauthRefreshTokenCountOrderByAggregateInput
    _max?: oauthRefreshTokenMaxOrderByAggregateInput
    _min?: oauthRefreshTokenMinOrderByAggregateInput
  }

  export type oauthRefreshTokenScalarWhereWithAggregatesInput = {
    AND?: oauthRefreshTokenScalarWhereWithAggregatesInput | oauthRefreshTokenScalarWhereWithAggregatesInput[]
    OR?: oauthRefreshTokenScalarWhereWithAggregatesInput[]
    NOT?: oauthRefreshTokenScalarWhereWithAggregatesInput | oauthRefreshTokenScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"oauthRefreshToken"> | string
    token?: StringWithAggregatesFilter<"oauthRefreshToken"> | string
    clientId?: StringWithAggregatesFilter<"oauthRefreshToken"> | string
    sessionId?: StringNullableWithAggregatesFilter<"oauthRefreshToken"> | string | null
    userId?: StringWithAggregatesFilter<"oauthRefreshToken"> | string
    referenceId?: StringNullableWithAggregatesFilter<"oauthRefreshToken"> | string | null
    authorizationCodeId?: StringNullableWithAggregatesFilter<"oauthRefreshToken"> | string | null
    resources?: StringNullableListFilter<"oauthRefreshToken">
    requestedUserInfoClaims?: StringNullableListFilter<"oauthRefreshToken">
    expiresAt?: DateTimeWithAggregatesFilter<"oauthRefreshToken"> | Date | string
    createdAt?: DateTimeWithAggregatesFilter<"oauthRefreshToken"> | Date | string
    revoked?: DateTimeNullableWithAggregatesFilter<"oauthRefreshToken"> | Date | string | null
    rotatedAt?: DateTimeNullableWithAggregatesFilter<"oauthRefreshToken"> | Date | string | null
    rotationReplayResponse?: StringNullableWithAggregatesFilter<"oauthRefreshToken"> | string | null
    rotationReplayExpiresAt?: DateTimeNullableWithAggregatesFilter<"oauthRefreshToken"> | Date | string | null
    authTime?: DateTimeNullableWithAggregatesFilter<"oauthRefreshToken"> | Date | string | null
    confirmation?: JsonNullableWithAggregatesFilter<"oauthRefreshToken">
    scopes?: StringNullableListFilter<"oauthRefreshToken">
  }

  export type oauthAccessTokenWhereInput = {
    AND?: oauthAccessTokenWhereInput | oauthAccessTokenWhereInput[]
    OR?: oauthAccessTokenWhereInput[]
    NOT?: oauthAccessTokenWhereInput | oauthAccessTokenWhereInput[]
    id?: StringFilter<"oauthAccessToken"> | string
    token?: StringFilter<"oauthAccessToken"> | string
    clientId?: StringFilter<"oauthAccessToken"> | string
    sessionId?: StringNullableFilter<"oauthAccessToken"> | string | null
    userId?: StringNullableFilter<"oauthAccessToken"> | string | null
    referenceId?: StringNullableFilter<"oauthAccessToken"> | string | null
    authorizationCodeId?: StringNullableFilter<"oauthAccessToken"> | string | null
    resources?: StringNullableListFilter<"oauthAccessToken">
    requestedUserInfoClaims?: StringNullableListFilter<"oauthAccessToken">
    refreshId?: StringNullableFilter<"oauthAccessToken"> | string | null
    expiresAt?: DateTimeFilter<"oauthAccessToken"> | Date | string
    createdAt?: DateTimeFilter<"oauthAccessToken"> | Date | string
    revoked?: DateTimeNullableFilter<"oauthAccessToken"> | Date | string | null
    confirmation?: JsonNullableFilter<"oauthAccessToken">
    scopes?: StringNullableListFilter<"oauthAccessToken">
  }

  export type oauthAccessTokenOrderByWithRelationInput = {
    id?: SortOrder
    token?: SortOrder
    clientId?: SortOrder
    sessionId?: SortOrderInput | SortOrder
    userId?: SortOrderInput | SortOrder
    referenceId?: SortOrderInput | SortOrder
    authorizationCodeId?: SortOrderInput | SortOrder
    resources?: SortOrder
    requestedUserInfoClaims?: SortOrder
    refreshId?: SortOrderInput | SortOrder
    expiresAt?: SortOrder
    createdAt?: SortOrder
    revoked?: SortOrderInput | SortOrder
    confirmation?: SortOrderInput | SortOrder
    scopes?: SortOrder
  }

  export type oauthAccessTokenWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    token?: string
    AND?: oauthAccessTokenWhereInput | oauthAccessTokenWhereInput[]
    OR?: oauthAccessTokenWhereInput[]
    NOT?: oauthAccessTokenWhereInput | oauthAccessTokenWhereInput[]
    clientId?: StringFilter<"oauthAccessToken"> | string
    sessionId?: StringNullableFilter<"oauthAccessToken"> | string | null
    userId?: StringNullableFilter<"oauthAccessToken"> | string | null
    referenceId?: StringNullableFilter<"oauthAccessToken"> | string | null
    authorizationCodeId?: StringNullableFilter<"oauthAccessToken"> | string | null
    resources?: StringNullableListFilter<"oauthAccessToken">
    requestedUserInfoClaims?: StringNullableListFilter<"oauthAccessToken">
    refreshId?: StringNullableFilter<"oauthAccessToken"> | string | null
    expiresAt?: DateTimeFilter<"oauthAccessToken"> | Date | string
    createdAt?: DateTimeFilter<"oauthAccessToken"> | Date | string
    revoked?: DateTimeNullableFilter<"oauthAccessToken"> | Date | string | null
    confirmation?: JsonNullableFilter<"oauthAccessToken">
    scopes?: StringNullableListFilter<"oauthAccessToken">
  }, "id" | "token">

  export type oauthAccessTokenOrderByWithAggregationInput = {
    id?: SortOrder
    token?: SortOrder
    clientId?: SortOrder
    sessionId?: SortOrderInput | SortOrder
    userId?: SortOrderInput | SortOrder
    referenceId?: SortOrderInput | SortOrder
    authorizationCodeId?: SortOrderInput | SortOrder
    resources?: SortOrder
    requestedUserInfoClaims?: SortOrder
    refreshId?: SortOrderInput | SortOrder
    expiresAt?: SortOrder
    createdAt?: SortOrder
    revoked?: SortOrderInput | SortOrder
    confirmation?: SortOrderInput | SortOrder
    scopes?: SortOrder
    _count?: oauthAccessTokenCountOrderByAggregateInput
    _max?: oauthAccessTokenMaxOrderByAggregateInput
    _min?: oauthAccessTokenMinOrderByAggregateInput
  }

  export type oauthAccessTokenScalarWhereWithAggregatesInput = {
    AND?: oauthAccessTokenScalarWhereWithAggregatesInput | oauthAccessTokenScalarWhereWithAggregatesInput[]
    OR?: oauthAccessTokenScalarWhereWithAggregatesInput[]
    NOT?: oauthAccessTokenScalarWhereWithAggregatesInput | oauthAccessTokenScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"oauthAccessToken"> | string
    token?: StringWithAggregatesFilter<"oauthAccessToken"> | string
    clientId?: StringWithAggregatesFilter<"oauthAccessToken"> | string
    sessionId?: StringNullableWithAggregatesFilter<"oauthAccessToken"> | string | null
    userId?: StringNullableWithAggregatesFilter<"oauthAccessToken"> | string | null
    referenceId?: StringNullableWithAggregatesFilter<"oauthAccessToken"> | string | null
    authorizationCodeId?: StringNullableWithAggregatesFilter<"oauthAccessToken"> | string | null
    resources?: StringNullableListFilter<"oauthAccessToken">
    requestedUserInfoClaims?: StringNullableListFilter<"oauthAccessToken">
    refreshId?: StringNullableWithAggregatesFilter<"oauthAccessToken"> | string | null
    expiresAt?: DateTimeWithAggregatesFilter<"oauthAccessToken"> | Date | string
    createdAt?: DateTimeWithAggregatesFilter<"oauthAccessToken"> | Date | string
    revoked?: DateTimeNullableWithAggregatesFilter<"oauthAccessToken"> | Date | string | null
    confirmation?: JsonNullableWithAggregatesFilter<"oauthAccessToken">
    scopes?: StringNullableListFilter<"oauthAccessToken">
  }

  export type oauthConsentWhereInput = {
    AND?: oauthConsentWhereInput | oauthConsentWhereInput[]
    OR?: oauthConsentWhereInput[]
    NOT?: oauthConsentWhereInput | oauthConsentWhereInput[]
    id?: StringFilter<"oauthConsent"> | string
    clientId?: StringFilter<"oauthConsent"> | string
    userId?: StringNullableFilter<"oauthConsent"> | string | null
    referenceId?: StringNullableFilter<"oauthConsent"> | string | null
    resources?: StringNullableListFilter<"oauthConsent">
    requestedUserInfoClaims?: StringNullableListFilter<"oauthConsent">
    scopes?: StringNullableListFilter<"oauthConsent">
    createdAt?: DateTimeFilter<"oauthConsent"> | Date | string
    updatedAt?: DateTimeFilter<"oauthConsent"> | Date | string
  }

  export type oauthConsentOrderByWithRelationInput = {
    id?: SortOrder
    clientId?: SortOrder
    userId?: SortOrderInput | SortOrder
    referenceId?: SortOrderInput | SortOrder
    resources?: SortOrder
    requestedUserInfoClaims?: SortOrder
    scopes?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type oauthConsentWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    AND?: oauthConsentWhereInput | oauthConsentWhereInput[]
    OR?: oauthConsentWhereInput[]
    NOT?: oauthConsentWhereInput | oauthConsentWhereInput[]
    clientId?: StringFilter<"oauthConsent"> | string
    userId?: StringNullableFilter<"oauthConsent"> | string | null
    referenceId?: StringNullableFilter<"oauthConsent"> | string | null
    resources?: StringNullableListFilter<"oauthConsent">
    requestedUserInfoClaims?: StringNullableListFilter<"oauthConsent">
    scopes?: StringNullableListFilter<"oauthConsent">
    createdAt?: DateTimeFilter<"oauthConsent"> | Date | string
    updatedAt?: DateTimeFilter<"oauthConsent"> | Date | string
  }, "id">

  export type oauthConsentOrderByWithAggregationInput = {
    id?: SortOrder
    clientId?: SortOrder
    userId?: SortOrderInput | SortOrder
    referenceId?: SortOrderInput | SortOrder
    resources?: SortOrder
    requestedUserInfoClaims?: SortOrder
    scopes?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    _count?: oauthConsentCountOrderByAggregateInput
    _max?: oauthConsentMaxOrderByAggregateInput
    _min?: oauthConsentMinOrderByAggregateInput
  }

  export type oauthConsentScalarWhereWithAggregatesInput = {
    AND?: oauthConsentScalarWhereWithAggregatesInput | oauthConsentScalarWhereWithAggregatesInput[]
    OR?: oauthConsentScalarWhereWithAggregatesInput[]
    NOT?: oauthConsentScalarWhereWithAggregatesInput | oauthConsentScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"oauthConsent"> | string
    clientId?: StringWithAggregatesFilter<"oauthConsent"> | string
    userId?: StringNullableWithAggregatesFilter<"oauthConsent"> | string | null
    referenceId?: StringNullableWithAggregatesFilter<"oauthConsent"> | string | null
    resources?: StringNullableListFilter<"oauthConsent">
    requestedUserInfoClaims?: StringNullableListFilter<"oauthConsent">
    scopes?: StringNullableListFilter<"oauthConsent">
    createdAt?: DateTimeWithAggregatesFilter<"oauthConsent"> | Date | string
    updatedAt?: DateTimeWithAggregatesFilter<"oauthConsent"> | Date | string
  }

  export type oauthClientAssertionWhereInput = {
    AND?: oauthClientAssertionWhereInput | oauthClientAssertionWhereInput[]
    OR?: oauthClientAssertionWhereInput[]
    NOT?: oauthClientAssertionWhereInput | oauthClientAssertionWhereInput[]
    id?: StringFilter<"oauthClientAssertion"> | string
    expiresAt?: DateTimeFilter<"oauthClientAssertion"> | Date | string
  }

  export type oauthClientAssertionOrderByWithRelationInput = {
    id?: SortOrder
    expiresAt?: SortOrder
  }

  export type oauthClientAssertionWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    AND?: oauthClientAssertionWhereInput | oauthClientAssertionWhereInput[]
    OR?: oauthClientAssertionWhereInput[]
    NOT?: oauthClientAssertionWhereInput | oauthClientAssertionWhereInput[]
    expiresAt?: DateTimeFilter<"oauthClientAssertion"> | Date | string
  }, "id">

  export type oauthClientAssertionOrderByWithAggregationInput = {
    id?: SortOrder
    expiresAt?: SortOrder
    _count?: oauthClientAssertionCountOrderByAggregateInput
    _max?: oauthClientAssertionMaxOrderByAggregateInput
    _min?: oauthClientAssertionMinOrderByAggregateInput
  }

  export type oauthClientAssertionScalarWhereWithAggregatesInput = {
    AND?: oauthClientAssertionScalarWhereWithAggregatesInput | oauthClientAssertionScalarWhereWithAggregatesInput[]
    OR?: oauthClientAssertionScalarWhereWithAggregatesInput[]
    NOT?: oauthClientAssertionScalarWhereWithAggregatesInput | oauthClientAssertionScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"oauthClientAssertion"> | string
    expiresAt?: DateTimeWithAggregatesFilter<"oauthClientAssertion"> | Date | string
  }

  export type UserCreateInput = {
    id: string
    name: string
    email: string
    emailVerified?: boolean
    image?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    sessions?: SessionCreateNestedManyWithoutUserInput
    accounts?: AccountCreateNestedManyWithoutUserInput
  }

  export type UserUncheckedCreateInput = {
    id: string
    name: string
    email: string
    emailVerified?: boolean
    image?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    sessions?: SessionUncheckedCreateNestedManyWithoutUserInput
    accounts?: AccountUncheckedCreateNestedManyWithoutUserInput
  }

  export type UserUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    email?: StringFieldUpdateOperationsInput | string
    emailVerified?: BoolFieldUpdateOperationsInput | boolean
    image?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    sessions?: SessionUpdateManyWithoutUserNestedInput
    accounts?: AccountUpdateManyWithoutUserNestedInput
  }

  export type UserUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    email?: StringFieldUpdateOperationsInput | string
    emailVerified?: BoolFieldUpdateOperationsInput | boolean
    image?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    sessions?: SessionUncheckedUpdateManyWithoutUserNestedInput
    accounts?: AccountUncheckedUpdateManyWithoutUserNestedInput
  }

  export type UserCreateManyInput = {
    id: string
    name: string
    email: string
    emailVerified?: boolean
    image?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type UserUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    email?: StringFieldUpdateOperationsInput | string
    emailVerified?: BoolFieldUpdateOperationsInput | boolean
    image?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type UserUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    email?: StringFieldUpdateOperationsInput | string
    emailVerified?: BoolFieldUpdateOperationsInput | boolean
    image?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type SessionCreateInput = {
    id: string
    expiresAt: Date | string
    token: string
    createdAt?: Date | string
    updatedAt?: Date | string
    ipAddress?: string | null
    userAgent?: string | null
    user: UserCreateNestedOneWithoutSessionsInput
  }

  export type SessionUncheckedCreateInput = {
    id: string
    expiresAt: Date | string
    token: string
    createdAt?: Date | string
    updatedAt?: Date | string
    ipAddress?: string | null
    userAgent?: string | null
    userId: string
  }

  export type SessionUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    token?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    ipAddress?: NullableStringFieldUpdateOperationsInput | string | null
    userAgent?: NullableStringFieldUpdateOperationsInput | string | null
    user?: UserUpdateOneRequiredWithoutSessionsNestedInput
  }

  export type SessionUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    token?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    ipAddress?: NullableStringFieldUpdateOperationsInput | string | null
    userAgent?: NullableStringFieldUpdateOperationsInput | string | null
    userId?: StringFieldUpdateOperationsInput | string
  }

  export type SessionCreateManyInput = {
    id: string
    expiresAt: Date | string
    token: string
    createdAt?: Date | string
    updatedAt?: Date | string
    ipAddress?: string | null
    userAgent?: string | null
    userId: string
  }

  export type SessionUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    token?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    ipAddress?: NullableStringFieldUpdateOperationsInput | string | null
    userAgent?: NullableStringFieldUpdateOperationsInput | string | null
  }

  export type SessionUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    token?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    ipAddress?: NullableStringFieldUpdateOperationsInput | string | null
    userAgent?: NullableStringFieldUpdateOperationsInput | string | null
    userId?: StringFieldUpdateOperationsInput | string
  }

  export type AccountCreateInput = {
    id: string
    accountId: string
    providerId: string
    accessToken?: string | null
    refreshToken?: string | null
    idToken?: string | null
    accessTokenExpiresAt?: Date | string | null
    refreshTokenExpiresAt?: Date | string | null
    scope?: string | null
    password?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    user: UserCreateNestedOneWithoutAccountsInput
  }

  export type AccountUncheckedCreateInput = {
    id: string
    accountId: string
    providerId: string
    userId: string
    accessToken?: string | null
    refreshToken?: string | null
    idToken?: string | null
    accessTokenExpiresAt?: Date | string | null
    refreshTokenExpiresAt?: Date | string | null
    scope?: string | null
    password?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type AccountUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    accountId?: StringFieldUpdateOperationsInput | string
    providerId?: StringFieldUpdateOperationsInput | string
    accessToken?: NullableStringFieldUpdateOperationsInput | string | null
    refreshToken?: NullableStringFieldUpdateOperationsInput | string | null
    idToken?: NullableStringFieldUpdateOperationsInput | string | null
    accessTokenExpiresAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    refreshTokenExpiresAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    scope?: NullableStringFieldUpdateOperationsInput | string | null
    password?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    user?: UserUpdateOneRequiredWithoutAccountsNestedInput
  }

  export type AccountUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    accountId?: StringFieldUpdateOperationsInput | string
    providerId?: StringFieldUpdateOperationsInput | string
    userId?: StringFieldUpdateOperationsInput | string
    accessToken?: NullableStringFieldUpdateOperationsInput | string | null
    refreshToken?: NullableStringFieldUpdateOperationsInput | string | null
    idToken?: NullableStringFieldUpdateOperationsInput | string | null
    accessTokenExpiresAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    refreshTokenExpiresAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    scope?: NullableStringFieldUpdateOperationsInput | string | null
    password?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type AccountCreateManyInput = {
    id: string
    accountId: string
    providerId: string
    userId: string
    accessToken?: string | null
    refreshToken?: string | null
    idToken?: string | null
    accessTokenExpiresAt?: Date | string | null
    refreshTokenExpiresAt?: Date | string | null
    scope?: string | null
    password?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type AccountUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    accountId?: StringFieldUpdateOperationsInput | string
    providerId?: StringFieldUpdateOperationsInput | string
    accessToken?: NullableStringFieldUpdateOperationsInput | string | null
    refreshToken?: NullableStringFieldUpdateOperationsInput | string | null
    idToken?: NullableStringFieldUpdateOperationsInput | string | null
    accessTokenExpiresAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    refreshTokenExpiresAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    scope?: NullableStringFieldUpdateOperationsInput | string | null
    password?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type AccountUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    accountId?: StringFieldUpdateOperationsInput | string
    providerId?: StringFieldUpdateOperationsInput | string
    userId?: StringFieldUpdateOperationsInput | string
    accessToken?: NullableStringFieldUpdateOperationsInput | string | null
    refreshToken?: NullableStringFieldUpdateOperationsInput | string | null
    idToken?: NullableStringFieldUpdateOperationsInput | string | null
    accessTokenExpiresAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    refreshTokenExpiresAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    scope?: NullableStringFieldUpdateOperationsInput | string | null
    password?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type VerificationCreateInput = {
    id: string
    identifier: string
    value: string
    expiresAt: Date | string
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type VerificationUncheckedCreateInput = {
    id: string
    identifier: string
    value: string
    expiresAt: Date | string
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type VerificationUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    identifier?: StringFieldUpdateOperationsInput | string
    value?: StringFieldUpdateOperationsInput | string
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type VerificationUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    identifier?: StringFieldUpdateOperationsInput | string
    value?: StringFieldUpdateOperationsInput | string
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type VerificationCreateManyInput = {
    id: string
    identifier: string
    value: string
    expiresAt: Date | string
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type VerificationUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    identifier?: StringFieldUpdateOperationsInput | string
    value?: StringFieldUpdateOperationsInput | string
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type VerificationUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    identifier?: StringFieldUpdateOperationsInput | string
    value?: StringFieldUpdateOperationsInput | string
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type jwksCreateInput = {
    id: string
    publicKey: string
    privateKey: string
    createdAt: Date | string
    expiresAt?: Date | string | null
    alg?: string | null
    crv?: string | null
  }

  export type jwksUncheckedCreateInput = {
    id: string
    publicKey: string
    privateKey: string
    createdAt: Date | string
    expiresAt?: Date | string | null
    alg?: string | null
    crv?: string | null
  }

  export type jwksUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    publicKey?: StringFieldUpdateOperationsInput | string
    privateKey?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    expiresAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    alg?: NullableStringFieldUpdateOperationsInput | string | null
    crv?: NullableStringFieldUpdateOperationsInput | string | null
  }

  export type jwksUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    publicKey?: StringFieldUpdateOperationsInput | string
    privateKey?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    expiresAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    alg?: NullableStringFieldUpdateOperationsInput | string | null
    crv?: NullableStringFieldUpdateOperationsInput | string | null
  }

  export type jwksCreateManyInput = {
    id: string
    publicKey: string
    privateKey: string
    createdAt: Date | string
    expiresAt?: Date | string | null
    alg?: string | null
    crv?: string | null
  }

  export type jwksUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    publicKey?: StringFieldUpdateOperationsInput | string
    privateKey?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    expiresAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    alg?: NullableStringFieldUpdateOperationsInput | string | null
    crv?: NullableStringFieldUpdateOperationsInput | string | null
  }

  export type jwksUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    publicKey?: StringFieldUpdateOperationsInput | string
    privateKey?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    expiresAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    alg?: NullableStringFieldUpdateOperationsInput | string | null
    crv?: NullableStringFieldUpdateOperationsInput | string | null
  }

  export type oauthClientCreateInput = {
    id: string
    clientId: string
    clientSecret?: string | null
    clientDiscoveryId?: string | null
    disabled?: boolean | null
    skipConsent?: boolean | null
    enableEndSession?: boolean | null
    subjectType?: string | null
    scopes?: oauthClientCreatescopesInput | string[]
    clientCredentialsScopes?: oauthClientCreateclientCredentialsScopesInput | string[]
    userId?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    name?: string | null
    uri?: string | null
    icon?: string | null
    contacts?: oauthClientCreatecontactsInput | string[]
    tos?: string | null
    policy?: string | null
    softwareId?: string | null
    softwareVersion?: string | null
    softwareStatement?: string | null
    redirectUris?: oauthClientCreateredirectUrisInput | string[]
    postLogoutRedirectUris?: oauthClientCreatepostLogoutRedirectUrisInput | string[]
    backchannelLogoutUri?: string | null
    backchannelLogoutSessionRequired?: boolean | null
    tokenEndpointAuthMethod?: string | null
    applicationType?: string | null
    jwks?: string | null
    jwksUri?: string | null
    grantTypes?: oauthClientCreategrantTypesInput | string[]
    responseTypes?: oauthClientCreateresponseTypesInput | string[]
    requirePKCE?: boolean | null
    dpopBoundAccessTokens?: boolean | null
    referenceId?: string | null
    metadata?: NullableJsonNullValueInput | InputJsonValue
  }

  export type oauthClientUncheckedCreateInput = {
    id: string
    clientId: string
    clientSecret?: string | null
    clientDiscoveryId?: string | null
    disabled?: boolean | null
    skipConsent?: boolean | null
    enableEndSession?: boolean | null
    subjectType?: string | null
    scopes?: oauthClientCreatescopesInput | string[]
    clientCredentialsScopes?: oauthClientCreateclientCredentialsScopesInput | string[]
    userId?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    name?: string | null
    uri?: string | null
    icon?: string | null
    contacts?: oauthClientCreatecontactsInput | string[]
    tos?: string | null
    policy?: string | null
    softwareId?: string | null
    softwareVersion?: string | null
    softwareStatement?: string | null
    redirectUris?: oauthClientCreateredirectUrisInput | string[]
    postLogoutRedirectUris?: oauthClientCreatepostLogoutRedirectUrisInput | string[]
    backchannelLogoutUri?: string | null
    backchannelLogoutSessionRequired?: boolean | null
    tokenEndpointAuthMethod?: string | null
    applicationType?: string | null
    jwks?: string | null
    jwksUri?: string | null
    grantTypes?: oauthClientCreategrantTypesInput | string[]
    responseTypes?: oauthClientCreateresponseTypesInput | string[]
    requirePKCE?: boolean | null
    dpopBoundAccessTokens?: boolean | null
    referenceId?: string | null
    metadata?: NullableJsonNullValueInput | InputJsonValue
  }

  export type oauthClientUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    clientId?: StringFieldUpdateOperationsInput | string
    clientSecret?: NullableStringFieldUpdateOperationsInput | string | null
    clientDiscoveryId?: NullableStringFieldUpdateOperationsInput | string | null
    disabled?: NullableBoolFieldUpdateOperationsInput | boolean | null
    skipConsent?: NullableBoolFieldUpdateOperationsInput | boolean | null
    enableEndSession?: NullableBoolFieldUpdateOperationsInput | boolean | null
    subjectType?: NullableStringFieldUpdateOperationsInput | string | null
    scopes?: oauthClientUpdatescopesInput | string[]
    clientCredentialsScopes?: oauthClientUpdateclientCredentialsScopesInput | string[]
    userId?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    name?: NullableStringFieldUpdateOperationsInput | string | null
    uri?: NullableStringFieldUpdateOperationsInput | string | null
    icon?: NullableStringFieldUpdateOperationsInput | string | null
    contacts?: oauthClientUpdatecontactsInput | string[]
    tos?: NullableStringFieldUpdateOperationsInput | string | null
    policy?: NullableStringFieldUpdateOperationsInput | string | null
    softwareId?: NullableStringFieldUpdateOperationsInput | string | null
    softwareVersion?: NullableStringFieldUpdateOperationsInput | string | null
    softwareStatement?: NullableStringFieldUpdateOperationsInput | string | null
    redirectUris?: oauthClientUpdateredirectUrisInput | string[]
    postLogoutRedirectUris?: oauthClientUpdatepostLogoutRedirectUrisInput | string[]
    backchannelLogoutUri?: NullableStringFieldUpdateOperationsInput | string | null
    backchannelLogoutSessionRequired?: NullableBoolFieldUpdateOperationsInput | boolean | null
    tokenEndpointAuthMethod?: NullableStringFieldUpdateOperationsInput | string | null
    applicationType?: NullableStringFieldUpdateOperationsInput | string | null
    jwks?: NullableStringFieldUpdateOperationsInput | string | null
    jwksUri?: NullableStringFieldUpdateOperationsInput | string | null
    grantTypes?: oauthClientUpdategrantTypesInput | string[]
    responseTypes?: oauthClientUpdateresponseTypesInput | string[]
    requirePKCE?: NullableBoolFieldUpdateOperationsInput | boolean | null
    dpopBoundAccessTokens?: NullableBoolFieldUpdateOperationsInput | boolean | null
    referenceId?: NullableStringFieldUpdateOperationsInput | string | null
    metadata?: NullableJsonNullValueInput | InputJsonValue
  }

  export type oauthClientUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    clientId?: StringFieldUpdateOperationsInput | string
    clientSecret?: NullableStringFieldUpdateOperationsInput | string | null
    clientDiscoveryId?: NullableStringFieldUpdateOperationsInput | string | null
    disabled?: NullableBoolFieldUpdateOperationsInput | boolean | null
    skipConsent?: NullableBoolFieldUpdateOperationsInput | boolean | null
    enableEndSession?: NullableBoolFieldUpdateOperationsInput | boolean | null
    subjectType?: NullableStringFieldUpdateOperationsInput | string | null
    scopes?: oauthClientUpdatescopesInput | string[]
    clientCredentialsScopes?: oauthClientUpdateclientCredentialsScopesInput | string[]
    userId?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    name?: NullableStringFieldUpdateOperationsInput | string | null
    uri?: NullableStringFieldUpdateOperationsInput | string | null
    icon?: NullableStringFieldUpdateOperationsInput | string | null
    contacts?: oauthClientUpdatecontactsInput | string[]
    tos?: NullableStringFieldUpdateOperationsInput | string | null
    policy?: NullableStringFieldUpdateOperationsInput | string | null
    softwareId?: NullableStringFieldUpdateOperationsInput | string | null
    softwareVersion?: NullableStringFieldUpdateOperationsInput | string | null
    softwareStatement?: NullableStringFieldUpdateOperationsInput | string | null
    redirectUris?: oauthClientUpdateredirectUrisInput | string[]
    postLogoutRedirectUris?: oauthClientUpdatepostLogoutRedirectUrisInput | string[]
    backchannelLogoutUri?: NullableStringFieldUpdateOperationsInput | string | null
    backchannelLogoutSessionRequired?: NullableBoolFieldUpdateOperationsInput | boolean | null
    tokenEndpointAuthMethod?: NullableStringFieldUpdateOperationsInput | string | null
    applicationType?: NullableStringFieldUpdateOperationsInput | string | null
    jwks?: NullableStringFieldUpdateOperationsInput | string | null
    jwksUri?: NullableStringFieldUpdateOperationsInput | string | null
    grantTypes?: oauthClientUpdategrantTypesInput | string[]
    responseTypes?: oauthClientUpdateresponseTypesInput | string[]
    requirePKCE?: NullableBoolFieldUpdateOperationsInput | boolean | null
    dpopBoundAccessTokens?: NullableBoolFieldUpdateOperationsInput | boolean | null
    referenceId?: NullableStringFieldUpdateOperationsInput | string | null
    metadata?: NullableJsonNullValueInput | InputJsonValue
  }

  export type oauthClientCreateManyInput = {
    id: string
    clientId: string
    clientSecret?: string | null
    clientDiscoveryId?: string | null
    disabled?: boolean | null
    skipConsent?: boolean | null
    enableEndSession?: boolean | null
    subjectType?: string | null
    scopes?: oauthClientCreatescopesInput | string[]
    clientCredentialsScopes?: oauthClientCreateclientCredentialsScopesInput | string[]
    userId?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    name?: string | null
    uri?: string | null
    icon?: string | null
    contacts?: oauthClientCreatecontactsInput | string[]
    tos?: string | null
    policy?: string | null
    softwareId?: string | null
    softwareVersion?: string | null
    softwareStatement?: string | null
    redirectUris?: oauthClientCreateredirectUrisInput | string[]
    postLogoutRedirectUris?: oauthClientCreatepostLogoutRedirectUrisInput | string[]
    backchannelLogoutUri?: string | null
    backchannelLogoutSessionRequired?: boolean | null
    tokenEndpointAuthMethod?: string | null
    applicationType?: string | null
    jwks?: string | null
    jwksUri?: string | null
    grantTypes?: oauthClientCreategrantTypesInput | string[]
    responseTypes?: oauthClientCreateresponseTypesInput | string[]
    requirePKCE?: boolean | null
    dpopBoundAccessTokens?: boolean | null
    referenceId?: string | null
    metadata?: NullableJsonNullValueInput | InputJsonValue
  }

  export type oauthClientUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    clientId?: StringFieldUpdateOperationsInput | string
    clientSecret?: NullableStringFieldUpdateOperationsInput | string | null
    clientDiscoveryId?: NullableStringFieldUpdateOperationsInput | string | null
    disabled?: NullableBoolFieldUpdateOperationsInput | boolean | null
    skipConsent?: NullableBoolFieldUpdateOperationsInput | boolean | null
    enableEndSession?: NullableBoolFieldUpdateOperationsInput | boolean | null
    subjectType?: NullableStringFieldUpdateOperationsInput | string | null
    scopes?: oauthClientUpdatescopesInput | string[]
    clientCredentialsScopes?: oauthClientUpdateclientCredentialsScopesInput | string[]
    userId?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    name?: NullableStringFieldUpdateOperationsInput | string | null
    uri?: NullableStringFieldUpdateOperationsInput | string | null
    icon?: NullableStringFieldUpdateOperationsInput | string | null
    contacts?: oauthClientUpdatecontactsInput | string[]
    tos?: NullableStringFieldUpdateOperationsInput | string | null
    policy?: NullableStringFieldUpdateOperationsInput | string | null
    softwareId?: NullableStringFieldUpdateOperationsInput | string | null
    softwareVersion?: NullableStringFieldUpdateOperationsInput | string | null
    softwareStatement?: NullableStringFieldUpdateOperationsInput | string | null
    redirectUris?: oauthClientUpdateredirectUrisInput | string[]
    postLogoutRedirectUris?: oauthClientUpdatepostLogoutRedirectUrisInput | string[]
    backchannelLogoutUri?: NullableStringFieldUpdateOperationsInput | string | null
    backchannelLogoutSessionRequired?: NullableBoolFieldUpdateOperationsInput | boolean | null
    tokenEndpointAuthMethod?: NullableStringFieldUpdateOperationsInput | string | null
    applicationType?: NullableStringFieldUpdateOperationsInput | string | null
    jwks?: NullableStringFieldUpdateOperationsInput | string | null
    jwksUri?: NullableStringFieldUpdateOperationsInput | string | null
    grantTypes?: oauthClientUpdategrantTypesInput | string[]
    responseTypes?: oauthClientUpdateresponseTypesInput | string[]
    requirePKCE?: NullableBoolFieldUpdateOperationsInput | boolean | null
    dpopBoundAccessTokens?: NullableBoolFieldUpdateOperationsInput | boolean | null
    referenceId?: NullableStringFieldUpdateOperationsInput | string | null
    metadata?: NullableJsonNullValueInput | InputJsonValue
  }

  export type oauthClientUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    clientId?: StringFieldUpdateOperationsInput | string
    clientSecret?: NullableStringFieldUpdateOperationsInput | string | null
    clientDiscoveryId?: NullableStringFieldUpdateOperationsInput | string | null
    disabled?: NullableBoolFieldUpdateOperationsInput | boolean | null
    skipConsent?: NullableBoolFieldUpdateOperationsInput | boolean | null
    enableEndSession?: NullableBoolFieldUpdateOperationsInput | boolean | null
    subjectType?: NullableStringFieldUpdateOperationsInput | string | null
    scopes?: oauthClientUpdatescopesInput | string[]
    clientCredentialsScopes?: oauthClientUpdateclientCredentialsScopesInput | string[]
    userId?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    name?: NullableStringFieldUpdateOperationsInput | string | null
    uri?: NullableStringFieldUpdateOperationsInput | string | null
    icon?: NullableStringFieldUpdateOperationsInput | string | null
    contacts?: oauthClientUpdatecontactsInput | string[]
    tos?: NullableStringFieldUpdateOperationsInput | string | null
    policy?: NullableStringFieldUpdateOperationsInput | string | null
    softwareId?: NullableStringFieldUpdateOperationsInput | string | null
    softwareVersion?: NullableStringFieldUpdateOperationsInput | string | null
    softwareStatement?: NullableStringFieldUpdateOperationsInput | string | null
    redirectUris?: oauthClientUpdateredirectUrisInput | string[]
    postLogoutRedirectUris?: oauthClientUpdatepostLogoutRedirectUrisInput | string[]
    backchannelLogoutUri?: NullableStringFieldUpdateOperationsInput | string | null
    backchannelLogoutSessionRequired?: NullableBoolFieldUpdateOperationsInput | boolean | null
    tokenEndpointAuthMethod?: NullableStringFieldUpdateOperationsInput | string | null
    applicationType?: NullableStringFieldUpdateOperationsInput | string | null
    jwks?: NullableStringFieldUpdateOperationsInput | string | null
    jwksUri?: NullableStringFieldUpdateOperationsInput | string | null
    grantTypes?: oauthClientUpdategrantTypesInput | string[]
    responseTypes?: oauthClientUpdateresponseTypesInput | string[]
    requirePKCE?: NullableBoolFieldUpdateOperationsInput | boolean | null
    dpopBoundAccessTokens?: NullableBoolFieldUpdateOperationsInput | boolean | null
    referenceId?: NullableStringFieldUpdateOperationsInput | string | null
    metadata?: NullableJsonNullValueInput | InputJsonValue
  }

  export type oauthResourceCreateInput = {
    id: string
    identifier: string
    name: string
    accessTokenTtl?: number | null
    refreshTokenTtl?: number | null
    signingAlgorithm?: string | null
    signingKeyId?: string | null
    allowedScopes?: oauthResourceCreateallowedScopesInput | string[]
    customClaims?: NullableJsonNullValueInput | InputJsonValue
    dpopBoundAccessTokensRequired?: boolean | null
    disabled?: boolean | null
    policyVersion?: number | null
    metadata?: NullableJsonNullValueInput | InputJsonValue
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type oauthResourceUncheckedCreateInput = {
    id: string
    identifier: string
    name: string
    accessTokenTtl?: number | null
    refreshTokenTtl?: number | null
    signingAlgorithm?: string | null
    signingKeyId?: string | null
    allowedScopes?: oauthResourceCreateallowedScopesInput | string[]
    customClaims?: NullableJsonNullValueInput | InputJsonValue
    dpopBoundAccessTokensRequired?: boolean | null
    disabled?: boolean | null
    policyVersion?: number | null
    metadata?: NullableJsonNullValueInput | InputJsonValue
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type oauthResourceUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    identifier?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    accessTokenTtl?: NullableIntFieldUpdateOperationsInput | number | null
    refreshTokenTtl?: NullableIntFieldUpdateOperationsInput | number | null
    signingAlgorithm?: NullableStringFieldUpdateOperationsInput | string | null
    signingKeyId?: NullableStringFieldUpdateOperationsInput | string | null
    allowedScopes?: oauthResourceUpdateallowedScopesInput | string[]
    customClaims?: NullableJsonNullValueInput | InputJsonValue
    dpopBoundAccessTokensRequired?: NullableBoolFieldUpdateOperationsInput | boolean | null
    disabled?: NullableBoolFieldUpdateOperationsInput | boolean | null
    policyVersion?: NullableIntFieldUpdateOperationsInput | number | null
    metadata?: NullableJsonNullValueInput | InputJsonValue
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type oauthResourceUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    identifier?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    accessTokenTtl?: NullableIntFieldUpdateOperationsInput | number | null
    refreshTokenTtl?: NullableIntFieldUpdateOperationsInput | number | null
    signingAlgorithm?: NullableStringFieldUpdateOperationsInput | string | null
    signingKeyId?: NullableStringFieldUpdateOperationsInput | string | null
    allowedScopes?: oauthResourceUpdateallowedScopesInput | string[]
    customClaims?: NullableJsonNullValueInput | InputJsonValue
    dpopBoundAccessTokensRequired?: NullableBoolFieldUpdateOperationsInput | boolean | null
    disabled?: NullableBoolFieldUpdateOperationsInput | boolean | null
    policyVersion?: NullableIntFieldUpdateOperationsInput | number | null
    metadata?: NullableJsonNullValueInput | InputJsonValue
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type oauthResourceCreateManyInput = {
    id: string
    identifier: string
    name: string
    accessTokenTtl?: number | null
    refreshTokenTtl?: number | null
    signingAlgorithm?: string | null
    signingKeyId?: string | null
    allowedScopes?: oauthResourceCreateallowedScopesInput | string[]
    customClaims?: NullableJsonNullValueInput | InputJsonValue
    dpopBoundAccessTokensRequired?: boolean | null
    disabled?: boolean | null
    policyVersion?: number | null
    metadata?: NullableJsonNullValueInput | InputJsonValue
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type oauthResourceUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    identifier?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    accessTokenTtl?: NullableIntFieldUpdateOperationsInput | number | null
    refreshTokenTtl?: NullableIntFieldUpdateOperationsInput | number | null
    signingAlgorithm?: NullableStringFieldUpdateOperationsInput | string | null
    signingKeyId?: NullableStringFieldUpdateOperationsInput | string | null
    allowedScopes?: oauthResourceUpdateallowedScopesInput | string[]
    customClaims?: NullableJsonNullValueInput | InputJsonValue
    dpopBoundAccessTokensRequired?: NullableBoolFieldUpdateOperationsInput | boolean | null
    disabled?: NullableBoolFieldUpdateOperationsInput | boolean | null
    policyVersion?: NullableIntFieldUpdateOperationsInput | number | null
    metadata?: NullableJsonNullValueInput | InputJsonValue
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type oauthResourceUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    identifier?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    accessTokenTtl?: NullableIntFieldUpdateOperationsInput | number | null
    refreshTokenTtl?: NullableIntFieldUpdateOperationsInput | number | null
    signingAlgorithm?: NullableStringFieldUpdateOperationsInput | string | null
    signingKeyId?: NullableStringFieldUpdateOperationsInput | string | null
    allowedScopes?: oauthResourceUpdateallowedScopesInput | string[]
    customClaims?: NullableJsonNullValueInput | InputJsonValue
    dpopBoundAccessTokensRequired?: NullableBoolFieldUpdateOperationsInput | boolean | null
    disabled?: NullableBoolFieldUpdateOperationsInput | boolean | null
    policyVersion?: NullableIntFieldUpdateOperationsInput | number | null
    metadata?: NullableJsonNullValueInput | InputJsonValue
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type oauthClientResourceCreateInput = {
    id: string
    clientId: string
    resourceId: string
    metadata?: NullableJsonNullValueInput | InputJsonValue
    createdAt?: Date | string
  }

  export type oauthClientResourceUncheckedCreateInput = {
    id: string
    clientId: string
    resourceId: string
    metadata?: NullableJsonNullValueInput | InputJsonValue
    createdAt?: Date | string
  }

  export type oauthClientResourceUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    clientId?: StringFieldUpdateOperationsInput | string
    resourceId?: StringFieldUpdateOperationsInput | string
    metadata?: NullableJsonNullValueInput | InputJsonValue
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type oauthClientResourceUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    clientId?: StringFieldUpdateOperationsInput | string
    resourceId?: StringFieldUpdateOperationsInput | string
    metadata?: NullableJsonNullValueInput | InputJsonValue
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type oauthClientResourceCreateManyInput = {
    id: string
    clientId: string
    resourceId: string
    metadata?: NullableJsonNullValueInput | InputJsonValue
    createdAt?: Date | string
  }

  export type oauthClientResourceUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    clientId?: StringFieldUpdateOperationsInput | string
    resourceId?: StringFieldUpdateOperationsInput | string
    metadata?: NullableJsonNullValueInput | InputJsonValue
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type oauthClientResourceUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    clientId?: StringFieldUpdateOperationsInput | string
    resourceId?: StringFieldUpdateOperationsInput | string
    metadata?: NullableJsonNullValueInput | InputJsonValue
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type oauthRefreshTokenCreateInput = {
    id: string
    token: string
    clientId: string
    sessionId?: string | null
    userId: string
    referenceId?: string | null
    authorizationCodeId?: string | null
    resources?: oauthRefreshTokenCreateresourcesInput | string[]
    requestedUserInfoClaims?: oauthRefreshTokenCreaterequestedUserInfoClaimsInput | string[]
    expiresAt: Date | string
    createdAt: Date | string
    revoked?: Date | string | null
    rotatedAt?: Date | string | null
    rotationReplayResponse?: string | null
    rotationReplayExpiresAt?: Date | string | null
    authTime?: Date | string | null
    confirmation?: NullableJsonNullValueInput | InputJsonValue
    scopes?: oauthRefreshTokenCreatescopesInput | string[]
  }

  export type oauthRefreshTokenUncheckedCreateInput = {
    id: string
    token: string
    clientId: string
    sessionId?: string | null
    userId: string
    referenceId?: string | null
    authorizationCodeId?: string | null
    resources?: oauthRefreshTokenCreateresourcesInput | string[]
    requestedUserInfoClaims?: oauthRefreshTokenCreaterequestedUserInfoClaimsInput | string[]
    expiresAt: Date | string
    createdAt: Date | string
    revoked?: Date | string | null
    rotatedAt?: Date | string | null
    rotationReplayResponse?: string | null
    rotationReplayExpiresAt?: Date | string | null
    authTime?: Date | string | null
    confirmation?: NullableJsonNullValueInput | InputJsonValue
    scopes?: oauthRefreshTokenCreatescopesInput | string[]
  }

  export type oauthRefreshTokenUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    token?: StringFieldUpdateOperationsInput | string
    clientId?: StringFieldUpdateOperationsInput | string
    sessionId?: NullableStringFieldUpdateOperationsInput | string | null
    userId?: StringFieldUpdateOperationsInput | string
    referenceId?: NullableStringFieldUpdateOperationsInput | string | null
    authorizationCodeId?: NullableStringFieldUpdateOperationsInput | string | null
    resources?: oauthRefreshTokenUpdateresourcesInput | string[]
    requestedUserInfoClaims?: oauthRefreshTokenUpdaterequestedUserInfoClaimsInput | string[]
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    revoked?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    rotatedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    rotationReplayResponse?: NullableStringFieldUpdateOperationsInput | string | null
    rotationReplayExpiresAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    authTime?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    confirmation?: NullableJsonNullValueInput | InputJsonValue
    scopes?: oauthRefreshTokenUpdatescopesInput | string[]
  }

  export type oauthRefreshTokenUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    token?: StringFieldUpdateOperationsInput | string
    clientId?: StringFieldUpdateOperationsInput | string
    sessionId?: NullableStringFieldUpdateOperationsInput | string | null
    userId?: StringFieldUpdateOperationsInput | string
    referenceId?: NullableStringFieldUpdateOperationsInput | string | null
    authorizationCodeId?: NullableStringFieldUpdateOperationsInput | string | null
    resources?: oauthRefreshTokenUpdateresourcesInput | string[]
    requestedUserInfoClaims?: oauthRefreshTokenUpdaterequestedUserInfoClaimsInput | string[]
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    revoked?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    rotatedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    rotationReplayResponse?: NullableStringFieldUpdateOperationsInput | string | null
    rotationReplayExpiresAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    authTime?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    confirmation?: NullableJsonNullValueInput | InputJsonValue
    scopes?: oauthRefreshTokenUpdatescopesInput | string[]
  }

  export type oauthRefreshTokenCreateManyInput = {
    id: string
    token: string
    clientId: string
    sessionId?: string | null
    userId: string
    referenceId?: string | null
    authorizationCodeId?: string | null
    resources?: oauthRefreshTokenCreateresourcesInput | string[]
    requestedUserInfoClaims?: oauthRefreshTokenCreaterequestedUserInfoClaimsInput | string[]
    expiresAt: Date | string
    createdAt: Date | string
    revoked?: Date | string | null
    rotatedAt?: Date | string | null
    rotationReplayResponse?: string | null
    rotationReplayExpiresAt?: Date | string | null
    authTime?: Date | string | null
    confirmation?: NullableJsonNullValueInput | InputJsonValue
    scopes?: oauthRefreshTokenCreatescopesInput | string[]
  }

  export type oauthRefreshTokenUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    token?: StringFieldUpdateOperationsInput | string
    clientId?: StringFieldUpdateOperationsInput | string
    sessionId?: NullableStringFieldUpdateOperationsInput | string | null
    userId?: StringFieldUpdateOperationsInput | string
    referenceId?: NullableStringFieldUpdateOperationsInput | string | null
    authorizationCodeId?: NullableStringFieldUpdateOperationsInput | string | null
    resources?: oauthRefreshTokenUpdateresourcesInput | string[]
    requestedUserInfoClaims?: oauthRefreshTokenUpdaterequestedUserInfoClaimsInput | string[]
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    revoked?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    rotatedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    rotationReplayResponse?: NullableStringFieldUpdateOperationsInput | string | null
    rotationReplayExpiresAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    authTime?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    confirmation?: NullableJsonNullValueInput | InputJsonValue
    scopes?: oauthRefreshTokenUpdatescopesInput | string[]
  }

  export type oauthRefreshTokenUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    token?: StringFieldUpdateOperationsInput | string
    clientId?: StringFieldUpdateOperationsInput | string
    sessionId?: NullableStringFieldUpdateOperationsInput | string | null
    userId?: StringFieldUpdateOperationsInput | string
    referenceId?: NullableStringFieldUpdateOperationsInput | string | null
    authorizationCodeId?: NullableStringFieldUpdateOperationsInput | string | null
    resources?: oauthRefreshTokenUpdateresourcesInput | string[]
    requestedUserInfoClaims?: oauthRefreshTokenUpdaterequestedUserInfoClaimsInput | string[]
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    revoked?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    rotatedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    rotationReplayResponse?: NullableStringFieldUpdateOperationsInput | string | null
    rotationReplayExpiresAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    authTime?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    confirmation?: NullableJsonNullValueInput | InputJsonValue
    scopes?: oauthRefreshTokenUpdatescopesInput | string[]
  }

  export type oauthAccessTokenCreateInput = {
    id: string
    token: string
    clientId: string
    sessionId?: string | null
    userId?: string | null
    referenceId?: string | null
    authorizationCodeId?: string | null
    resources?: oauthAccessTokenCreateresourcesInput | string[]
    requestedUserInfoClaims?: oauthAccessTokenCreaterequestedUserInfoClaimsInput | string[]
    refreshId?: string | null
    expiresAt: Date | string
    createdAt: Date | string
    revoked?: Date | string | null
    confirmation?: NullableJsonNullValueInput | InputJsonValue
    scopes?: oauthAccessTokenCreatescopesInput | string[]
  }

  export type oauthAccessTokenUncheckedCreateInput = {
    id: string
    token: string
    clientId: string
    sessionId?: string | null
    userId?: string | null
    referenceId?: string | null
    authorizationCodeId?: string | null
    resources?: oauthAccessTokenCreateresourcesInput | string[]
    requestedUserInfoClaims?: oauthAccessTokenCreaterequestedUserInfoClaimsInput | string[]
    refreshId?: string | null
    expiresAt: Date | string
    createdAt: Date | string
    revoked?: Date | string | null
    confirmation?: NullableJsonNullValueInput | InputJsonValue
    scopes?: oauthAccessTokenCreatescopesInput | string[]
  }

  export type oauthAccessTokenUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    token?: StringFieldUpdateOperationsInput | string
    clientId?: StringFieldUpdateOperationsInput | string
    sessionId?: NullableStringFieldUpdateOperationsInput | string | null
    userId?: NullableStringFieldUpdateOperationsInput | string | null
    referenceId?: NullableStringFieldUpdateOperationsInput | string | null
    authorizationCodeId?: NullableStringFieldUpdateOperationsInput | string | null
    resources?: oauthAccessTokenUpdateresourcesInput | string[]
    requestedUserInfoClaims?: oauthAccessTokenUpdaterequestedUserInfoClaimsInput | string[]
    refreshId?: NullableStringFieldUpdateOperationsInput | string | null
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    revoked?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    confirmation?: NullableJsonNullValueInput | InputJsonValue
    scopes?: oauthAccessTokenUpdatescopesInput | string[]
  }

  export type oauthAccessTokenUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    token?: StringFieldUpdateOperationsInput | string
    clientId?: StringFieldUpdateOperationsInput | string
    sessionId?: NullableStringFieldUpdateOperationsInput | string | null
    userId?: NullableStringFieldUpdateOperationsInput | string | null
    referenceId?: NullableStringFieldUpdateOperationsInput | string | null
    authorizationCodeId?: NullableStringFieldUpdateOperationsInput | string | null
    resources?: oauthAccessTokenUpdateresourcesInput | string[]
    requestedUserInfoClaims?: oauthAccessTokenUpdaterequestedUserInfoClaimsInput | string[]
    refreshId?: NullableStringFieldUpdateOperationsInput | string | null
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    revoked?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    confirmation?: NullableJsonNullValueInput | InputJsonValue
    scopes?: oauthAccessTokenUpdatescopesInput | string[]
  }

  export type oauthAccessTokenCreateManyInput = {
    id: string
    token: string
    clientId: string
    sessionId?: string | null
    userId?: string | null
    referenceId?: string | null
    authorizationCodeId?: string | null
    resources?: oauthAccessTokenCreateresourcesInput | string[]
    requestedUserInfoClaims?: oauthAccessTokenCreaterequestedUserInfoClaimsInput | string[]
    refreshId?: string | null
    expiresAt: Date | string
    createdAt: Date | string
    revoked?: Date | string | null
    confirmation?: NullableJsonNullValueInput | InputJsonValue
    scopes?: oauthAccessTokenCreatescopesInput | string[]
  }

  export type oauthAccessTokenUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    token?: StringFieldUpdateOperationsInput | string
    clientId?: StringFieldUpdateOperationsInput | string
    sessionId?: NullableStringFieldUpdateOperationsInput | string | null
    userId?: NullableStringFieldUpdateOperationsInput | string | null
    referenceId?: NullableStringFieldUpdateOperationsInput | string | null
    authorizationCodeId?: NullableStringFieldUpdateOperationsInput | string | null
    resources?: oauthAccessTokenUpdateresourcesInput | string[]
    requestedUserInfoClaims?: oauthAccessTokenUpdaterequestedUserInfoClaimsInput | string[]
    refreshId?: NullableStringFieldUpdateOperationsInput | string | null
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    revoked?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    confirmation?: NullableJsonNullValueInput | InputJsonValue
    scopes?: oauthAccessTokenUpdatescopesInput | string[]
  }

  export type oauthAccessTokenUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    token?: StringFieldUpdateOperationsInput | string
    clientId?: StringFieldUpdateOperationsInput | string
    sessionId?: NullableStringFieldUpdateOperationsInput | string | null
    userId?: NullableStringFieldUpdateOperationsInput | string | null
    referenceId?: NullableStringFieldUpdateOperationsInput | string | null
    authorizationCodeId?: NullableStringFieldUpdateOperationsInput | string | null
    resources?: oauthAccessTokenUpdateresourcesInput | string[]
    requestedUserInfoClaims?: oauthAccessTokenUpdaterequestedUserInfoClaimsInput | string[]
    refreshId?: NullableStringFieldUpdateOperationsInput | string | null
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    revoked?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    confirmation?: NullableJsonNullValueInput | InputJsonValue
    scopes?: oauthAccessTokenUpdatescopesInput | string[]
  }

  export type oauthConsentCreateInput = {
    id: string
    clientId: string
    userId?: string | null
    referenceId?: string | null
    resources?: oauthConsentCreateresourcesInput | string[]
    requestedUserInfoClaims?: oauthConsentCreaterequestedUserInfoClaimsInput | string[]
    scopes?: oauthConsentCreatescopesInput | string[]
    createdAt: Date | string
    updatedAt: Date | string
  }

  export type oauthConsentUncheckedCreateInput = {
    id: string
    clientId: string
    userId?: string | null
    referenceId?: string | null
    resources?: oauthConsentCreateresourcesInput | string[]
    requestedUserInfoClaims?: oauthConsentCreaterequestedUserInfoClaimsInput | string[]
    scopes?: oauthConsentCreatescopesInput | string[]
    createdAt: Date | string
    updatedAt: Date | string
  }

  export type oauthConsentUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    clientId?: StringFieldUpdateOperationsInput | string
    userId?: NullableStringFieldUpdateOperationsInput | string | null
    referenceId?: NullableStringFieldUpdateOperationsInput | string | null
    resources?: oauthConsentUpdateresourcesInput | string[]
    requestedUserInfoClaims?: oauthConsentUpdaterequestedUserInfoClaimsInput | string[]
    scopes?: oauthConsentUpdatescopesInput | string[]
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type oauthConsentUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    clientId?: StringFieldUpdateOperationsInput | string
    userId?: NullableStringFieldUpdateOperationsInput | string | null
    referenceId?: NullableStringFieldUpdateOperationsInput | string | null
    resources?: oauthConsentUpdateresourcesInput | string[]
    requestedUserInfoClaims?: oauthConsentUpdaterequestedUserInfoClaimsInput | string[]
    scopes?: oauthConsentUpdatescopesInput | string[]
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type oauthConsentCreateManyInput = {
    id: string
    clientId: string
    userId?: string | null
    referenceId?: string | null
    resources?: oauthConsentCreateresourcesInput | string[]
    requestedUserInfoClaims?: oauthConsentCreaterequestedUserInfoClaimsInput | string[]
    scopes?: oauthConsentCreatescopesInput | string[]
    createdAt: Date | string
    updatedAt: Date | string
  }

  export type oauthConsentUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    clientId?: StringFieldUpdateOperationsInput | string
    userId?: NullableStringFieldUpdateOperationsInput | string | null
    referenceId?: NullableStringFieldUpdateOperationsInput | string | null
    resources?: oauthConsentUpdateresourcesInput | string[]
    requestedUserInfoClaims?: oauthConsentUpdaterequestedUserInfoClaimsInput | string[]
    scopes?: oauthConsentUpdatescopesInput | string[]
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type oauthConsentUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    clientId?: StringFieldUpdateOperationsInput | string
    userId?: NullableStringFieldUpdateOperationsInput | string | null
    referenceId?: NullableStringFieldUpdateOperationsInput | string | null
    resources?: oauthConsentUpdateresourcesInput | string[]
    requestedUserInfoClaims?: oauthConsentUpdaterequestedUserInfoClaimsInput | string[]
    scopes?: oauthConsentUpdatescopesInput | string[]
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type oauthClientAssertionCreateInput = {
    id: string
    expiresAt: Date | string
  }

  export type oauthClientAssertionUncheckedCreateInput = {
    id: string
    expiresAt: Date | string
  }

  export type oauthClientAssertionUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type oauthClientAssertionUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type oauthClientAssertionCreateManyInput = {
    id: string
    expiresAt: Date | string
  }

  export type oauthClientAssertionUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type oauthClientAssertionUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type StringFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel>
    in?: string[] | ListStringFieldRefInput<$PrismaModel>
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel>
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    mode?: QueryMode
    not?: NestedStringFilter<$PrismaModel> | string
  }

  export type BoolFilter<$PrismaModel = never> = {
    equals?: boolean | BooleanFieldRefInput<$PrismaModel>
    not?: NestedBoolFilter<$PrismaModel> | boolean
  }

  export type StringNullableFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel> | null
    in?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    mode?: QueryMode
    not?: NestedStringNullableFilter<$PrismaModel> | string | null
  }

  export type DateTimeFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeFilter<$PrismaModel> | Date | string
  }

  export type SessionListRelationFilter = {
    every?: SessionWhereInput
    some?: SessionWhereInput
    none?: SessionWhereInput
  }

  export type AccountListRelationFilter = {
    every?: AccountWhereInput
    some?: AccountWhereInput
    none?: AccountWhereInput
  }

  export type SortOrderInput = {
    sort: SortOrder
    nulls?: NullsOrder
  }

  export type SessionOrderByRelationAggregateInput = {
    _count?: SortOrder
  }

  export type AccountOrderByRelationAggregateInput = {
    _count?: SortOrder
  }

  export type UserCountOrderByAggregateInput = {
    id?: SortOrder
    name?: SortOrder
    email?: SortOrder
    emailVerified?: SortOrder
    image?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type UserMaxOrderByAggregateInput = {
    id?: SortOrder
    name?: SortOrder
    email?: SortOrder
    emailVerified?: SortOrder
    image?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type UserMinOrderByAggregateInput = {
    id?: SortOrder
    name?: SortOrder
    email?: SortOrder
    emailVerified?: SortOrder
    image?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type StringWithAggregatesFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel>
    in?: string[] | ListStringFieldRefInput<$PrismaModel>
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel>
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    mode?: QueryMode
    not?: NestedStringWithAggregatesFilter<$PrismaModel> | string
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedStringFilter<$PrismaModel>
    _max?: NestedStringFilter<$PrismaModel>
  }

  export type BoolWithAggregatesFilter<$PrismaModel = never> = {
    equals?: boolean | BooleanFieldRefInput<$PrismaModel>
    not?: NestedBoolWithAggregatesFilter<$PrismaModel> | boolean
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedBoolFilter<$PrismaModel>
    _max?: NestedBoolFilter<$PrismaModel>
  }

  export type StringNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel> | null
    in?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    mode?: QueryMode
    not?: NestedStringNullableWithAggregatesFilter<$PrismaModel> | string | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedStringNullableFilter<$PrismaModel>
    _max?: NestedStringNullableFilter<$PrismaModel>
  }

  export type DateTimeWithAggregatesFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeWithAggregatesFilter<$PrismaModel> | Date | string
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedDateTimeFilter<$PrismaModel>
    _max?: NestedDateTimeFilter<$PrismaModel>
  }

  export type UserScalarRelationFilter = {
    is?: UserWhereInput
    isNot?: UserWhereInput
  }

  export type SessionCountOrderByAggregateInput = {
    id?: SortOrder
    expiresAt?: SortOrder
    token?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    ipAddress?: SortOrder
    userAgent?: SortOrder
    userId?: SortOrder
  }

  export type SessionMaxOrderByAggregateInput = {
    id?: SortOrder
    expiresAt?: SortOrder
    token?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    ipAddress?: SortOrder
    userAgent?: SortOrder
    userId?: SortOrder
  }

  export type SessionMinOrderByAggregateInput = {
    id?: SortOrder
    expiresAt?: SortOrder
    token?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    ipAddress?: SortOrder
    userAgent?: SortOrder
    userId?: SortOrder
  }

  export type DateTimeNullableFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel> | null
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeNullableFilter<$PrismaModel> | Date | string | null
  }

  export type AccountCountOrderByAggregateInput = {
    id?: SortOrder
    accountId?: SortOrder
    providerId?: SortOrder
    userId?: SortOrder
    accessToken?: SortOrder
    refreshToken?: SortOrder
    idToken?: SortOrder
    accessTokenExpiresAt?: SortOrder
    refreshTokenExpiresAt?: SortOrder
    scope?: SortOrder
    password?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type AccountMaxOrderByAggregateInput = {
    id?: SortOrder
    accountId?: SortOrder
    providerId?: SortOrder
    userId?: SortOrder
    accessToken?: SortOrder
    refreshToken?: SortOrder
    idToken?: SortOrder
    accessTokenExpiresAt?: SortOrder
    refreshTokenExpiresAt?: SortOrder
    scope?: SortOrder
    password?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type AccountMinOrderByAggregateInput = {
    id?: SortOrder
    accountId?: SortOrder
    providerId?: SortOrder
    userId?: SortOrder
    accessToken?: SortOrder
    refreshToken?: SortOrder
    idToken?: SortOrder
    accessTokenExpiresAt?: SortOrder
    refreshTokenExpiresAt?: SortOrder
    scope?: SortOrder
    password?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type DateTimeNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel> | null
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeNullableWithAggregatesFilter<$PrismaModel> | Date | string | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedDateTimeNullableFilter<$PrismaModel>
    _max?: NestedDateTimeNullableFilter<$PrismaModel>
  }

  export type VerificationCountOrderByAggregateInput = {
    id?: SortOrder
    identifier?: SortOrder
    value?: SortOrder
    expiresAt?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type VerificationMaxOrderByAggregateInput = {
    id?: SortOrder
    identifier?: SortOrder
    value?: SortOrder
    expiresAt?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type VerificationMinOrderByAggregateInput = {
    id?: SortOrder
    identifier?: SortOrder
    value?: SortOrder
    expiresAt?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type jwksCountOrderByAggregateInput = {
    id?: SortOrder
    publicKey?: SortOrder
    privateKey?: SortOrder
    createdAt?: SortOrder
    expiresAt?: SortOrder
    alg?: SortOrder
    crv?: SortOrder
  }

  export type jwksMaxOrderByAggregateInput = {
    id?: SortOrder
    publicKey?: SortOrder
    privateKey?: SortOrder
    createdAt?: SortOrder
    expiresAt?: SortOrder
    alg?: SortOrder
    crv?: SortOrder
  }

  export type jwksMinOrderByAggregateInput = {
    id?: SortOrder
    publicKey?: SortOrder
    privateKey?: SortOrder
    createdAt?: SortOrder
    expiresAt?: SortOrder
    alg?: SortOrder
    crv?: SortOrder
  }

  export type BoolNullableFilter<$PrismaModel = never> = {
    equals?: boolean | BooleanFieldRefInput<$PrismaModel> | null
    not?: NestedBoolNullableFilter<$PrismaModel> | boolean | null
  }

  export type StringNullableListFilter<$PrismaModel = never> = {
    equals?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    has?: string | StringFieldRefInput<$PrismaModel> | null
    hasEvery?: string[] | ListStringFieldRefInput<$PrismaModel>
    hasSome?: string[] | ListStringFieldRefInput<$PrismaModel>
    isEmpty?: boolean
  }
  export type JsonNullableFilter<$PrismaModel = never> =
    | PatchUndefined<
        Either<Required<JsonNullableFilterBase<$PrismaModel>>, Exclude<keyof Required<JsonNullableFilterBase<$PrismaModel>>, 'path'>>,
        Required<JsonNullableFilterBase<$PrismaModel>>
      >
    | OptionalFlat<Omit<Required<JsonNullableFilterBase<$PrismaModel>>, 'path'>>

  export type JsonNullableFilterBase<$PrismaModel = never> = {
    equals?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | JsonNullValueFilter
    path?: string[]
    mode?: QueryMode | EnumQueryModeFieldRefInput<$PrismaModel>
    string_contains?: string | StringFieldRefInput<$PrismaModel>
    string_starts_with?: string | StringFieldRefInput<$PrismaModel>
    string_ends_with?: string | StringFieldRefInput<$PrismaModel>
    array_starts_with?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | null
    array_ends_with?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | null
    array_contains?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | null
    lt?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    lte?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    gt?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    gte?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    not?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | JsonNullValueFilter
  }

  export type oauthClientCountOrderByAggregateInput = {
    id?: SortOrder
    clientId?: SortOrder
    clientSecret?: SortOrder
    clientDiscoveryId?: SortOrder
    disabled?: SortOrder
    skipConsent?: SortOrder
    enableEndSession?: SortOrder
    subjectType?: SortOrder
    scopes?: SortOrder
    clientCredentialsScopes?: SortOrder
    userId?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    name?: SortOrder
    uri?: SortOrder
    icon?: SortOrder
    contacts?: SortOrder
    tos?: SortOrder
    policy?: SortOrder
    softwareId?: SortOrder
    softwareVersion?: SortOrder
    softwareStatement?: SortOrder
    redirectUris?: SortOrder
    postLogoutRedirectUris?: SortOrder
    backchannelLogoutUri?: SortOrder
    backchannelLogoutSessionRequired?: SortOrder
    tokenEndpointAuthMethod?: SortOrder
    applicationType?: SortOrder
    jwks?: SortOrder
    jwksUri?: SortOrder
    grantTypes?: SortOrder
    responseTypes?: SortOrder
    requirePKCE?: SortOrder
    dpopBoundAccessTokens?: SortOrder
    referenceId?: SortOrder
    metadata?: SortOrder
  }

  export type oauthClientMaxOrderByAggregateInput = {
    id?: SortOrder
    clientId?: SortOrder
    clientSecret?: SortOrder
    clientDiscoveryId?: SortOrder
    disabled?: SortOrder
    skipConsent?: SortOrder
    enableEndSession?: SortOrder
    subjectType?: SortOrder
    userId?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    name?: SortOrder
    uri?: SortOrder
    icon?: SortOrder
    tos?: SortOrder
    policy?: SortOrder
    softwareId?: SortOrder
    softwareVersion?: SortOrder
    softwareStatement?: SortOrder
    backchannelLogoutUri?: SortOrder
    backchannelLogoutSessionRequired?: SortOrder
    tokenEndpointAuthMethod?: SortOrder
    applicationType?: SortOrder
    jwks?: SortOrder
    jwksUri?: SortOrder
    requirePKCE?: SortOrder
    dpopBoundAccessTokens?: SortOrder
    referenceId?: SortOrder
  }

  export type oauthClientMinOrderByAggregateInput = {
    id?: SortOrder
    clientId?: SortOrder
    clientSecret?: SortOrder
    clientDiscoveryId?: SortOrder
    disabled?: SortOrder
    skipConsent?: SortOrder
    enableEndSession?: SortOrder
    subjectType?: SortOrder
    userId?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    name?: SortOrder
    uri?: SortOrder
    icon?: SortOrder
    tos?: SortOrder
    policy?: SortOrder
    softwareId?: SortOrder
    softwareVersion?: SortOrder
    softwareStatement?: SortOrder
    backchannelLogoutUri?: SortOrder
    backchannelLogoutSessionRequired?: SortOrder
    tokenEndpointAuthMethod?: SortOrder
    applicationType?: SortOrder
    jwks?: SortOrder
    jwksUri?: SortOrder
    requirePKCE?: SortOrder
    dpopBoundAccessTokens?: SortOrder
    referenceId?: SortOrder
  }

  export type BoolNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: boolean | BooleanFieldRefInput<$PrismaModel> | null
    not?: NestedBoolNullableWithAggregatesFilter<$PrismaModel> | boolean | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedBoolNullableFilter<$PrismaModel>
    _max?: NestedBoolNullableFilter<$PrismaModel>
  }
  export type JsonNullableWithAggregatesFilter<$PrismaModel = never> =
    | PatchUndefined<
        Either<Required<JsonNullableWithAggregatesFilterBase<$PrismaModel>>, Exclude<keyof Required<JsonNullableWithAggregatesFilterBase<$PrismaModel>>, 'path'>>,
        Required<JsonNullableWithAggregatesFilterBase<$PrismaModel>>
      >
    | OptionalFlat<Omit<Required<JsonNullableWithAggregatesFilterBase<$PrismaModel>>, 'path'>>

  export type JsonNullableWithAggregatesFilterBase<$PrismaModel = never> = {
    equals?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | JsonNullValueFilter
    path?: string[]
    mode?: QueryMode | EnumQueryModeFieldRefInput<$PrismaModel>
    string_contains?: string | StringFieldRefInput<$PrismaModel>
    string_starts_with?: string | StringFieldRefInput<$PrismaModel>
    string_ends_with?: string | StringFieldRefInput<$PrismaModel>
    array_starts_with?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | null
    array_ends_with?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | null
    array_contains?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | null
    lt?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    lte?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    gt?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    gte?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    not?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | JsonNullValueFilter
    _count?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedJsonNullableFilter<$PrismaModel>
    _max?: NestedJsonNullableFilter<$PrismaModel>
  }

  export type IntNullableFilter<$PrismaModel = never> = {
    equals?: number | IntFieldRefInput<$PrismaModel> | null
    in?: number[] | ListIntFieldRefInput<$PrismaModel> | null
    notIn?: number[] | ListIntFieldRefInput<$PrismaModel> | null
    lt?: number | IntFieldRefInput<$PrismaModel>
    lte?: number | IntFieldRefInput<$PrismaModel>
    gt?: number | IntFieldRefInput<$PrismaModel>
    gte?: number | IntFieldRefInput<$PrismaModel>
    not?: NestedIntNullableFilter<$PrismaModel> | number | null
  }

  export type oauthResourceCountOrderByAggregateInput = {
    id?: SortOrder
    identifier?: SortOrder
    name?: SortOrder
    accessTokenTtl?: SortOrder
    refreshTokenTtl?: SortOrder
    signingAlgorithm?: SortOrder
    signingKeyId?: SortOrder
    allowedScopes?: SortOrder
    customClaims?: SortOrder
    dpopBoundAccessTokensRequired?: SortOrder
    disabled?: SortOrder
    policyVersion?: SortOrder
    metadata?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type oauthResourceAvgOrderByAggregateInput = {
    accessTokenTtl?: SortOrder
    refreshTokenTtl?: SortOrder
    policyVersion?: SortOrder
  }

  export type oauthResourceMaxOrderByAggregateInput = {
    id?: SortOrder
    identifier?: SortOrder
    name?: SortOrder
    accessTokenTtl?: SortOrder
    refreshTokenTtl?: SortOrder
    signingAlgorithm?: SortOrder
    signingKeyId?: SortOrder
    dpopBoundAccessTokensRequired?: SortOrder
    disabled?: SortOrder
    policyVersion?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type oauthResourceMinOrderByAggregateInput = {
    id?: SortOrder
    identifier?: SortOrder
    name?: SortOrder
    accessTokenTtl?: SortOrder
    refreshTokenTtl?: SortOrder
    signingAlgorithm?: SortOrder
    signingKeyId?: SortOrder
    dpopBoundAccessTokensRequired?: SortOrder
    disabled?: SortOrder
    policyVersion?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type oauthResourceSumOrderByAggregateInput = {
    accessTokenTtl?: SortOrder
    refreshTokenTtl?: SortOrder
    policyVersion?: SortOrder
  }

  export type IntNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: number | IntFieldRefInput<$PrismaModel> | null
    in?: number[] | ListIntFieldRefInput<$PrismaModel> | null
    notIn?: number[] | ListIntFieldRefInput<$PrismaModel> | null
    lt?: number | IntFieldRefInput<$PrismaModel>
    lte?: number | IntFieldRefInput<$PrismaModel>
    gt?: number | IntFieldRefInput<$PrismaModel>
    gte?: number | IntFieldRefInput<$PrismaModel>
    not?: NestedIntNullableWithAggregatesFilter<$PrismaModel> | number | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _avg?: NestedFloatNullableFilter<$PrismaModel>
    _sum?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedIntNullableFilter<$PrismaModel>
    _max?: NestedIntNullableFilter<$PrismaModel>
  }

  export type oauthClientResourceClientIdResourceIdCompoundUniqueInput = {
    clientId: string
    resourceId: string
  }

  export type oauthClientResourceCountOrderByAggregateInput = {
    id?: SortOrder
    clientId?: SortOrder
    resourceId?: SortOrder
    metadata?: SortOrder
    createdAt?: SortOrder
  }

  export type oauthClientResourceMaxOrderByAggregateInput = {
    id?: SortOrder
    clientId?: SortOrder
    resourceId?: SortOrder
    createdAt?: SortOrder
  }

  export type oauthClientResourceMinOrderByAggregateInput = {
    id?: SortOrder
    clientId?: SortOrder
    resourceId?: SortOrder
    createdAt?: SortOrder
  }

  export type oauthRefreshTokenCountOrderByAggregateInput = {
    id?: SortOrder
    token?: SortOrder
    clientId?: SortOrder
    sessionId?: SortOrder
    userId?: SortOrder
    referenceId?: SortOrder
    authorizationCodeId?: SortOrder
    resources?: SortOrder
    requestedUserInfoClaims?: SortOrder
    expiresAt?: SortOrder
    createdAt?: SortOrder
    revoked?: SortOrder
    rotatedAt?: SortOrder
    rotationReplayResponse?: SortOrder
    rotationReplayExpiresAt?: SortOrder
    authTime?: SortOrder
    confirmation?: SortOrder
    scopes?: SortOrder
  }

  export type oauthRefreshTokenMaxOrderByAggregateInput = {
    id?: SortOrder
    token?: SortOrder
    clientId?: SortOrder
    sessionId?: SortOrder
    userId?: SortOrder
    referenceId?: SortOrder
    authorizationCodeId?: SortOrder
    expiresAt?: SortOrder
    createdAt?: SortOrder
    revoked?: SortOrder
    rotatedAt?: SortOrder
    rotationReplayResponse?: SortOrder
    rotationReplayExpiresAt?: SortOrder
    authTime?: SortOrder
  }

  export type oauthRefreshTokenMinOrderByAggregateInput = {
    id?: SortOrder
    token?: SortOrder
    clientId?: SortOrder
    sessionId?: SortOrder
    userId?: SortOrder
    referenceId?: SortOrder
    authorizationCodeId?: SortOrder
    expiresAt?: SortOrder
    createdAt?: SortOrder
    revoked?: SortOrder
    rotatedAt?: SortOrder
    rotationReplayResponse?: SortOrder
    rotationReplayExpiresAt?: SortOrder
    authTime?: SortOrder
  }

  export type oauthAccessTokenCountOrderByAggregateInput = {
    id?: SortOrder
    token?: SortOrder
    clientId?: SortOrder
    sessionId?: SortOrder
    userId?: SortOrder
    referenceId?: SortOrder
    authorizationCodeId?: SortOrder
    resources?: SortOrder
    requestedUserInfoClaims?: SortOrder
    refreshId?: SortOrder
    expiresAt?: SortOrder
    createdAt?: SortOrder
    revoked?: SortOrder
    confirmation?: SortOrder
    scopes?: SortOrder
  }

  export type oauthAccessTokenMaxOrderByAggregateInput = {
    id?: SortOrder
    token?: SortOrder
    clientId?: SortOrder
    sessionId?: SortOrder
    userId?: SortOrder
    referenceId?: SortOrder
    authorizationCodeId?: SortOrder
    refreshId?: SortOrder
    expiresAt?: SortOrder
    createdAt?: SortOrder
    revoked?: SortOrder
  }

  export type oauthAccessTokenMinOrderByAggregateInput = {
    id?: SortOrder
    token?: SortOrder
    clientId?: SortOrder
    sessionId?: SortOrder
    userId?: SortOrder
    referenceId?: SortOrder
    authorizationCodeId?: SortOrder
    refreshId?: SortOrder
    expiresAt?: SortOrder
    createdAt?: SortOrder
    revoked?: SortOrder
  }

  export type oauthConsentCountOrderByAggregateInput = {
    id?: SortOrder
    clientId?: SortOrder
    userId?: SortOrder
    referenceId?: SortOrder
    resources?: SortOrder
    requestedUserInfoClaims?: SortOrder
    scopes?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type oauthConsentMaxOrderByAggregateInput = {
    id?: SortOrder
    clientId?: SortOrder
    userId?: SortOrder
    referenceId?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type oauthConsentMinOrderByAggregateInput = {
    id?: SortOrder
    clientId?: SortOrder
    userId?: SortOrder
    referenceId?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type oauthClientAssertionCountOrderByAggregateInput = {
    id?: SortOrder
    expiresAt?: SortOrder
  }

  export type oauthClientAssertionMaxOrderByAggregateInput = {
    id?: SortOrder
    expiresAt?: SortOrder
  }

  export type oauthClientAssertionMinOrderByAggregateInput = {
    id?: SortOrder
    expiresAt?: SortOrder
  }

  export type SessionCreateNestedManyWithoutUserInput = {
    create?: XOR<SessionCreateWithoutUserInput, SessionUncheckedCreateWithoutUserInput> | SessionCreateWithoutUserInput[] | SessionUncheckedCreateWithoutUserInput[]
    connectOrCreate?: SessionCreateOrConnectWithoutUserInput | SessionCreateOrConnectWithoutUserInput[]
    createMany?: SessionCreateManyUserInputEnvelope
    connect?: SessionWhereUniqueInput | SessionWhereUniqueInput[]
  }

  export type AccountCreateNestedManyWithoutUserInput = {
    create?: XOR<AccountCreateWithoutUserInput, AccountUncheckedCreateWithoutUserInput> | AccountCreateWithoutUserInput[] | AccountUncheckedCreateWithoutUserInput[]
    connectOrCreate?: AccountCreateOrConnectWithoutUserInput | AccountCreateOrConnectWithoutUserInput[]
    createMany?: AccountCreateManyUserInputEnvelope
    connect?: AccountWhereUniqueInput | AccountWhereUniqueInput[]
  }

  export type SessionUncheckedCreateNestedManyWithoutUserInput = {
    create?: XOR<SessionCreateWithoutUserInput, SessionUncheckedCreateWithoutUserInput> | SessionCreateWithoutUserInput[] | SessionUncheckedCreateWithoutUserInput[]
    connectOrCreate?: SessionCreateOrConnectWithoutUserInput | SessionCreateOrConnectWithoutUserInput[]
    createMany?: SessionCreateManyUserInputEnvelope
    connect?: SessionWhereUniqueInput | SessionWhereUniqueInput[]
  }

  export type AccountUncheckedCreateNestedManyWithoutUserInput = {
    create?: XOR<AccountCreateWithoutUserInput, AccountUncheckedCreateWithoutUserInput> | AccountCreateWithoutUserInput[] | AccountUncheckedCreateWithoutUserInput[]
    connectOrCreate?: AccountCreateOrConnectWithoutUserInput | AccountCreateOrConnectWithoutUserInput[]
    createMany?: AccountCreateManyUserInputEnvelope
    connect?: AccountWhereUniqueInput | AccountWhereUniqueInput[]
  }

  export type StringFieldUpdateOperationsInput = {
    set?: string
  }

  export type BoolFieldUpdateOperationsInput = {
    set?: boolean
  }

  export type NullableStringFieldUpdateOperationsInput = {
    set?: string | null
  }

  export type DateTimeFieldUpdateOperationsInput = {
    set?: Date | string
  }

  export type SessionUpdateManyWithoutUserNestedInput = {
    create?: XOR<SessionCreateWithoutUserInput, SessionUncheckedCreateWithoutUserInput> | SessionCreateWithoutUserInput[] | SessionUncheckedCreateWithoutUserInput[]
    connectOrCreate?: SessionCreateOrConnectWithoutUserInput | SessionCreateOrConnectWithoutUserInput[]
    upsert?: SessionUpsertWithWhereUniqueWithoutUserInput | SessionUpsertWithWhereUniqueWithoutUserInput[]
    createMany?: SessionCreateManyUserInputEnvelope
    set?: SessionWhereUniqueInput | SessionWhereUniqueInput[]
    disconnect?: SessionWhereUniqueInput | SessionWhereUniqueInput[]
    delete?: SessionWhereUniqueInput | SessionWhereUniqueInput[]
    connect?: SessionWhereUniqueInput | SessionWhereUniqueInput[]
    update?: SessionUpdateWithWhereUniqueWithoutUserInput | SessionUpdateWithWhereUniqueWithoutUserInput[]
    updateMany?: SessionUpdateManyWithWhereWithoutUserInput | SessionUpdateManyWithWhereWithoutUserInput[]
    deleteMany?: SessionScalarWhereInput | SessionScalarWhereInput[]
  }

  export type AccountUpdateManyWithoutUserNestedInput = {
    create?: XOR<AccountCreateWithoutUserInput, AccountUncheckedCreateWithoutUserInput> | AccountCreateWithoutUserInput[] | AccountUncheckedCreateWithoutUserInput[]
    connectOrCreate?: AccountCreateOrConnectWithoutUserInput | AccountCreateOrConnectWithoutUserInput[]
    upsert?: AccountUpsertWithWhereUniqueWithoutUserInput | AccountUpsertWithWhereUniqueWithoutUserInput[]
    createMany?: AccountCreateManyUserInputEnvelope
    set?: AccountWhereUniqueInput | AccountWhereUniqueInput[]
    disconnect?: AccountWhereUniqueInput | AccountWhereUniqueInput[]
    delete?: AccountWhereUniqueInput | AccountWhereUniqueInput[]
    connect?: AccountWhereUniqueInput | AccountWhereUniqueInput[]
    update?: AccountUpdateWithWhereUniqueWithoutUserInput | AccountUpdateWithWhereUniqueWithoutUserInput[]
    updateMany?: AccountUpdateManyWithWhereWithoutUserInput | AccountUpdateManyWithWhereWithoutUserInput[]
    deleteMany?: AccountScalarWhereInput | AccountScalarWhereInput[]
  }

  export type SessionUncheckedUpdateManyWithoutUserNestedInput = {
    create?: XOR<SessionCreateWithoutUserInput, SessionUncheckedCreateWithoutUserInput> | SessionCreateWithoutUserInput[] | SessionUncheckedCreateWithoutUserInput[]
    connectOrCreate?: SessionCreateOrConnectWithoutUserInput | SessionCreateOrConnectWithoutUserInput[]
    upsert?: SessionUpsertWithWhereUniqueWithoutUserInput | SessionUpsertWithWhereUniqueWithoutUserInput[]
    createMany?: SessionCreateManyUserInputEnvelope
    set?: SessionWhereUniqueInput | SessionWhereUniqueInput[]
    disconnect?: SessionWhereUniqueInput | SessionWhereUniqueInput[]
    delete?: SessionWhereUniqueInput | SessionWhereUniqueInput[]
    connect?: SessionWhereUniqueInput | SessionWhereUniqueInput[]
    update?: SessionUpdateWithWhereUniqueWithoutUserInput | SessionUpdateWithWhereUniqueWithoutUserInput[]
    updateMany?: SessionUpdateManyWithWhereWithoutUserInput | SessionUpdateManyWithWhereWithoutUserInput[]
    deleteMany?: SessionScalarWhereInput | SessionScalarWhereInput[]
  }

  export type AccountUncheckedUpdateManyWithoutUserNestedInput = {
    create?: XOR<AccountCreateWithoutUserInput, AccountUncheckedCreateWithoutUserInput> | AccountCreateWithoutUserInput[] | AccountUncheckedCreateWithoutUserInput[]
    connectOrCreate?: AccountCreateOrConnectWithoutUserInput | AccountCreateOrConnectWithoutUserInput[]
    upsert?: AccountUpsertWithWhereUniqueWithoutUserInput | AccountUpsertWithWhereUniqueWithoutUserInput[]
    createMany?: AccountCreateManyUserInputEnvelope
    set?: AccountWhereUniqueInput | AccountWhereUniqueInput[]
    disconnect?: AccountWhereUniqueInput | AccountWhereUniqueInput[]
    delete?: AccountWhereUniqueInput | AccountWhereUniqueInput[]
    connect?: AccountWhereUniqueInput | AccountWhereUniqueInput[]
    update?: AccountUpdateWithWhereUniqueWithoutUserInput | AccountUpdateWithWhereUniqueWithoutUserInput[]
    updateMany?: AccountUpdateManyWithWhereWithoutUserInput | AccountUpdateManyWithWhereWithoutUserInput[]
    deleteMany?: AccountScalarWhereInput | AccountScalarWhereInput[]
  }

  export type UserCreateNestedOneWithoutSessionsInput = {
    create?: XOR<UserCreateWithoutSessionsInput, UserUncheckedCreateWithoutSessionsInput>
    connectOrCreate?: UserCreateOrConnectWithoutSessionsInput
    connect?: UserWhereUniqueInput
  }

  export type UserUpdateOneRequiredWithoutSessionsNestedInput = {
    create?: XOR<UserCreateWithoutSessionsInput, UserUncheckedCreateWithoutSessionsInput>
    connectOrCreate?: UserCreateOrConnectWithoutSessionsInput
    upsert?: UserUpsertWithoutSessionsInput
    connect?: UserWhereUniqueInput
    update?: XOR<XOR<UserUpdateToOneWithWhereWithoutSessionsInput, UserUpdateWithoutSessionsInput>, UserUncheckedUpdateWithoutSessionsInput>
  }

  export type UserCreateNestedOneWithoutAccountsInput = {
    create?: XOR<UserCreateWithoutAccountsInput, UserUncheckedCreateWithoutAccountsInput>
    connectOrCreate?: UserCreateOrConnectWithoutAccountsInput
    connect?: UserWhereUniqueInput
  }

  export type NullableDateTimeFieldUpdateOperationsInput = {
    set?: Date | string | null
  }

  export type UserUpdateOneRequiredWithoutAccountsNestedInput = {
    create?: XOR<UserCreateWithoutAccountsInput, UserUncheckedCreateWithoutAccountsInput>
    connectOrCreate?: UserCreateOrConnectWithoutAccountsInput
    upsert?: UserUpsertWithoutAccountsInput
    connect?: UserWhereUniqueInput
    update?: XOR<XOR<UserUpdateToOneWithWhereWithoutAccountsInput, UserUpdateWithoutAccountsInput>, UserUncheckedUpdateWithoutAccountsInput>
  }

  export type oauthClientCreatescopesInput = {
    set: string[]
  }

  export type oauthClientCreateclientCredentialsScopesInput = {
    set: string[]
  }

  export type oauthClientCreatecontactsInput = {
    set: string[]
  }

  export type oauthClientCreateredirectUrisInput = {
    set: string[]
  }

  export type oauthClientCreatepostLogoutRedirectUrisInput = {
    set: string[]
  }

  export type oauthClientCreategrantTypesInput = {
    set: string[]
  }

  export type oauthClientCreateresponseTypesInput = {
    set: string[]
  }

  export type NullableBoolFieldUpdateOperationsInput = {
    set?: boolean | null
  }

  export type oauthClientUpdatescopesInput = {
    set?: string[]
    push?: string | string[]
  }

  export type oauthClientUpdateclientCredentialsScopesInput = {
    set?: string[]
    push?: string | string[]
  }

  export type oauthClientUpdatecontactsInput = {
    set?: string[]
    push?: string | string[]
  }

  export type oauthClientUpdateredirectUrisInput = {
    set?: string[]
    push?: string | string[]
  }

  export type oauthClientUpdatepostLogoutRedirectUrisInput = {
    set?: string[]
    push?: string | string[]
  }

  export type oauthClientUpdategrantTypesInput = {
    set?: string[]
    push?: string | string[]
  }

  export type oauthClientUpdateresponseTypesInput = {
    set?: string[]
    push?: string | string[]
  }

  export type oauthResourceCreateallowedScopesInput = {
    set: string[]
  }

  export type NullableIntFieldUpdateOperationsInput = {
    set?: number | null
    increment?: number
    decrement?: number
    multiply?: number
    divide?: number
  }

  export type oauthResourceUpdateallowedScopesInput = {
    set?: string[]
    push?: string | string[]
  }

  export type oauthRefreshTokenCreateresourcesInput = {
    set: string[]
  }

  export type oauthRefreshTokenCreaterequestedUserInfoClaimsInput = {
    set: string[]
  }

  export type oauthRefreshTokenCreatescopesInput = {
    set: string[]
  }

  export type oauthRefreshTokenUpdateresourcesInput = {
    set?: string[]
    push?: string | string[]
  }

  export type oauthRefreshTokenUpdaterequestedUserInfoClaimsInput = {
    set?: string[]
    push?: string | string[]
  }

  export type oauthRefreshTokenUpdatescopesInput = {
    set?: string[]
    push?: string | string[]
  }

  export type oauthAccessTokenCreateresourcesInput = {
    set: string[]
  }

  export type oauthAccessTokenCreaterequestedUserInfoClaimsInput = {
    set: string[]
  }

  export type oauthAccessTokenCreatescopesInput = {
    set: string[]
  }

  export type oauthAccessTokenUpdateresourcesInput = {
    set?: string[]
    push?: string | string[]
  }

  export type oauthAccessTokenUpdaterequestedUserInfoClaimsInput = {
    set?: string[]
    push?: string | string[]
  }

  export type oauthAccessTokenUpdatescopesInput = {
    set?: string[]
    push?: string | string[]
  }

  export type oauthConsentCreateresourcesInput = {
    set: string[]
  }

  export type oauthConsentCreaterequestedUserInfoClaimsInput = {
    set: string[]
  }

  export type oauthConsentCreatescopesInput = {
    set: string[]
  }

  export type oauthConsentUpdateresourcesInput = {
    set?: string[]
    push?: string | string[]
  }

  export type oauthConsentUpdaterequestedUserInfoClaimsInput = {
    set?: string[]
    push?: string | string[]
  }

  export type oauthConsentUpdatescopesInput = {
    set?: string[]
    push?: string | string[]
  }

  export type NestedStringFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel>
    in?: string[] | ListStringFieldRefInput<$PrismaModel>
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel>
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    not?: NestedStringFilter<$PrismaModel> | string
  }

  export type NestedBoolFilter<$PrismaModel = never> = {
    equals?: boolean | BooleanFieldRefInput<$PrismaModel>
    not?: NestedBoolFilter<$PrismaModel> | boolean
  }

  export type NestedStringNullableFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel> | null
    in?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    not?: NestedStringNullableFilter<$PrismaModel> | string | null
  }

  export type NestedDateTimeFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeFilter<$PrismaModel> | Date | string
  }

  export type NestedStringWithAggregatesFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel>
    in?: string[] | ListStringFieldRefInput<$PrismaModel>
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel>
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    not?: NestedStringWithAggregatesFilter<$PrismaModel> | string
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedStringFilter<$PrismaModel>
    _max?: NestedStringFilter<$PrismaModel>
  }

  export type NestedIntFilter<$PrismaModel = never> = {
    equals?: number | IntFieldRefInput<$PrismaModel>
    in?: number[] | ListIntFieldRefInput<$PrismaModel>
    notIn?: number[] | ListIntFieldRefInput<$PrismaModel>
    lt?: number | IntFieldRefInput<$PrismaModel>
    lte?: number | IntFieldRefInput<$PrismaModel>
    gt?: number | IntFieldRefInput<$PrismaModel>
    gte?: number | IntFieldRefInput<$PrismaModel>
    not?: NestedIntFilter<$PrismaModel> | number
  }

  export type NestedBoolWithAggregatesFilter<$PrismaModel = never> = {
    equals?: boolean | BooleanFieldRefInput<$PrismaModel>
    not?: NestedBoolWithAggregatesFilter<$PrismaModel> | boolean
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedBoolFilter<$PrismaModel>
    _max?: NestedBoolFilter<$PrismaModel>
  }

  export type NestedStringNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel> | null
    in?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    not?: NestedStringNullableWithAggregatesFilter<$PrismaModel> | string | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedStringNullableFilter<$PrismaModel>
    _max?: NestedStringNullableFilter<$PrismaModel>
  }

  export type NestedIntNullableFilter<$PrismaModel = never> = {
    equals?: number | IntFieldRefInput<$PrismaModel> | null
    in?: number[] | ListIntFieldRefInput<$PrismaModel> | null
    notIn?: number[] | ListIntFieldRefInput<$PrismaModel> | null
    lt?: number | IntFieldRefInput<$PrismaModel>
    lte?: number | IntFieldRefInput<$PrismaModel>
    gt?: number | IntFieldRefInput<$PrismaModel>
    gte?: number | IntFieldRefInput<$PrismaModel>
    not?: NestedIntNullableFilter<$PrismaModel> | number | null
  }

  export type NestedDateTimeWithAggregatesFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeWithAggregatesFilter<$PrismaModel> | Date | string
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedDateTimeFilter<$PrismaModel>
    _max?: NestedDateTimeFilter<$PrismaModel>
  }

  export type NestedDateTimeNullableFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel> | null
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeNullableFilter<$PrismaModel> | Date | string | null
  }

  export type NestedDateTimeNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel> | null
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeNullableWithAggregatesFilter<$PrismaModel> | Date | string | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedDateTimeNullableFilter<$PrismaModel>
    _max?: NestedDateTimeNullableFilter<$PrismaModel>
  }

  export type NestedBoolNullableFilter<$PrismaModel = never> = {
    equals?: boolean | BooleanFieldRefInput<$PrismaModel> | null
    not?: NestedBoolNullableFilter<$PrismaModel> | boolean | null
  }

  export type NestedBoolNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: boolean | BooleanFieldRefInput<$PrismaModel> | null
    not?: NestedBoolNullableWithAggregatesFilter<$PrismaModel> | boolean | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedBoolNullableFilter<$PrismaModel>
    _max?: NestedBoolNullableFilter<$PrismaModel>
  }
  export type NestedJsonNullableFilter<$PrismaModel = never> =
    | PatchUndefined<
        Either<Required<NestedJsonNullableFilterBase<$PrismaModel>>, Exclude<keyof Required<NestedJsonNullableFilterBase<$PrismaModel>>, 'path'>>,
        Required<NestedJsonNullableFilterBase<$PrismaModel>>
      >
    | OptionalFlat<Omit<Required<NestedJsonNullableFilterBase<$PrismaModel>>, 'path'>>

  export type NestedJsonNullableFilterBase<$PrismaModel = never> = {
    equals?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | JsonNullValueFilter
    path?: string[]
    mode?: QueryMode | EnumQueryModeFieldRefInput<$PrismaModel>
    string_contains?: string | StringFieldRefInput<$PrismaModel>
    string_starts_with?: string | StringFieldRefInput<$PrismaModel>
    string_ends_with?: string | StringFieldRefInput<$PrismaModel>
    array_starts_with?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | null
    array_ends_with?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | null
    array_contains?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | null
    lt?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    lte?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    gt?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    gte?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    not?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | JsonNullValueFilter
  }

  export type NestedIntNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: number | IntFieldRefInput<$PrismaModel> | null
    in?: number[] | ListIntFieldRefInput<$PrismaModel> | null
    notIn?: number[] | ListIntFieldRefInput<$PrismaModel> | null
    lt?: number | IntFieldRefInput<$PrismaModel>
    lte?: number | IntFieldRefInput<$PrismaModel>
    gt?: number | IntFieldRefInput<$PrismaModel>
    gte?: number | IntFieldRefInput<$PrismaModel>
    not?: NestedIntNullableWithAggregatesFilter<$PrismaModel> | number | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _avg?: NestedFloatNullableFilter<$PrismaModel>
    _sum?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedIntNullableFilter<$PrismaModel>
    _max?: NestedIntNullableFilter<$PrismaModel>
  }

  export type NestedFloatNullableFilter<$PrismaModel = never> = {
    equals?: number | FloatFieldRefInput<$PrismaModel> | null
    in?: number[] | ListFloatFieldRefInput<$PrismaModel> | null
    notIn?: number[] | ListFloatFieldRefInput<$PrismaModel> | null
    lt?: number | FloatFieldRefInput<$PrismaModel>
    lte?: number | FloatFieldRefInput<$PrismaModel>
    gt?: number | FloatFieldRefInput<$PrismaModel>
    gte?: number | FloatFieldRefInput<$PrismaModel>
    not?: NestedFloatNullableFilter<$PrismaModel> | number | null
  }

  export type SessionCreateWithoutUserInput = {
    id: string
    expiresAt: Date | string
    token: string
    createdAt?: Date | string
    updatedAt?: Date | string
    ipAddress?: string | null
    userAgent?: string | null
  }

  export type SessionUncheckedCreateWithoutUserInput = {
    id: string
    expiresAt: Date | string
    token: string
    createdAt?: Date | string
    updatedAt?: Date | string
    ipAddress?: string | null
    userAgent?: string | null
  }

  export type SessionCreateOrConnectWithoutUserInput = {
    where: SessionWhereUniqueInput
    create: XOR<SessionCreateWithoutUserInput, SessionUncheckedCreateWithoutUserInput>
  }

  export type SessionCreateManyUserInputEnvelope = {
    data: SessionCreateManyUserInput | SessionCreateManyUserInput[]
    skipDuplicates?: boolean
  }

  export type AccountCreateWithoutUserInput = {
    id: string
    accountId: string
    providerId: string
    accessToken?: string | null
    refreshToken?: string | null
    idToken?: string | null
    accessTokenExpiresAt?: Date | string | null
    refreshTokenExpiresAt?: Date | string | null
    scope?: string | null
    password?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type AccountUncheckedCreateWithoutUserInput = {
    id: string
    accountId: string
    providerId: string
    accessToken?: string | null
    refreshToken?: string | null
    idToken?: string | null
    accessTokenExpiresAt?: Date | string | null
    refreshTokenExpiresAt?: Date | string | null
    scope?: string | null
    password?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type AccountCreateOrConnectWithoutUserInput = {
    where: AccountWhereUniqueInput
    create: XOR<AccountCreateWithoutUserInput, AccountUncheckedCreateWithoutUserInput>
  }

  export type AccountCreateManyUserInputEnvelope = {
    data: AccountCreateManyUserInput | AccountCreateManyUserInput[]
    skipDuplicates?: boolean
  }

  export type SessionUpsertWithWhereUniqueWithoutUserInput = {
    where: SessionWhereUniqueInput
    update: XOR<SessionUpdateWithoutUserInput, SessionUncheckedUpdateWithoutUserInput>
    create: XOR<SessionCreateWithoutUserInput, SessionUncheckedCreateWithoutUserInput>
  }

  export type SessionUpdateWithWhereUniqueWithoutUserInput = {
    where: SessionWhereUniqueInput
    data: XOR<SessionUpdateWithoutUserInput, SessionUncheckedUpdateWithoutUserInput>
  }

  export type SessionUpdateManyWithWhereWithoutUserInput = {
    where: SessionScalarWhereInput
    data: XOR<SessionUpdateManyMutationInput, SessionUncheckedUpdateManyWithoutUserInput>
  }

  export type SessionScalarWhereInput = {
    AND?: SessionScalarWhereInput | SessionScalarWhereInput[]
    OR?: SessionScalarWhereInput[]
    NOT?: SessionScalarWhereInput | SessionScalarWhereInput[]
    id?: StringFilter<"Session"> | string
    expiresAt?: DateTimeFilter<"Session"> | Date | string
    token?: StringFilter<"Session"> | string
    createdAt?: DateTimeFilter<"Session"> | Date | string
    updatedAt?: DateTimeFilter<"Session"> | Date | string
    ipAddress?: StringNullableFilter<"Session"> | string | null
    userAgent?: StringNullableFilter<"Session"> | string | null
    userId?: StringFilter<"Session"> | string
  }

  export type AccountUpsertWithWhereUniqueWithoutUserInput = {
    where: AccountWhereUniqueInput
    update: XOR<AccountUpdateWithoutUserInput, AccountUncheckedUpdateWithoutUserInput>
    create: XOR<AccountCreateWithoutUserInput, AccountUncheckedCreateWithoutUserInput>
  }

  export type AccountUpdateWithWhereUniqueWithoutUserInput = {
    where: AccountWhereUniqueInput
    data: XOR<AccountUpdateWithoutUserInput, AccountUncheckedUpdateWithoutUserInput>
  }

  export type AccountUpdateManyWithWhereWithoutUserInput = {
    where: AccountScalarWhereInput
    data: XOR<AccountUpdateManyMutationInput, AccountUncheckedUpdateManyWithoutUserInput>
  }

  export type AccountScalarWhereInput = {
    AND?: AccountScalarWhereInput | AccountScalarWhereInput[]
    OR?: AccountScalarWhereInput[]
    NOT?: AccountScalarWhereInput | AccountScalarWhereInput[]
    id?: StringFilter<"Account"> | string
    accountId?: StringFilter<"Account"> | string
    providerId?: StringFilter<"Account"> | string
    userId?: StringFilter<"Account"> | string
    accessToken?: StringNullableFilter<"Account"> | string | null
    refreshToken?: StringNullableFilter<"Account"> | string | null
    idToken?: StringNullableFilter<"Account"> | string | null
    accessTokenExpiresAt?: DateTimeNullableFilter<"Account"> | Date | string | null
    refreshTokenExpiresAt?: DateTimeNullableFilter<"Account"> | Date | string | null
    scope?: StringNullableFilter<"Account"> | string | null
    password?: StringNullableFilter<"Account"> | string | null
    createdAt?: DateTimeFilter<"Account"> | Date | string
    updatedAt?: DateTimeFilter<"Account"> | Date | string
  }

  export type UserCreateWithoutSessionsInput = {
    id: string
    name: string
    email: string
    emailVerified?: boolean
    image?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    accounts?: AccountCreateNestedManyWithoutUserInput
  }

  export type UserUncheckedCreateWithoutSessionsInput = {
    id: string
    name: string
    email: string
    emailVerified?: boolean
    image?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    accounts?: AccountUncheckedCreateNestedManyWithoutUserInput
  }

  export type UserCreateOrConnectWithoutSessionsInput = {
    where: UserWhereUniqueInput
    create: XOR<UserCreateWithoutSessionsInput, UserUncheckedCreateWithoutSessionsInput>
  }

  export type UserUpsertWithoutSessionsInput = {
    update: XOR<UserUpdateWithoutSessionsInput, UserUncheckedUpdateWithoutSessionsInput>
    create: XOR<UserCreateWithoutSessionsInput, UserUncheckedCreateWithoutSessionsInput>
    where?: UserWhereInput
  }

  export type UserUpdateToOneWithWhereWithoutSessionsInput = {
    where?: UserWhereInput
    data: XOR<UserUpdateWithoutSessionsInput, UserUncheckedUpdateWithoutSessionsInput>
  }

  export type UserUpdateWithoutSessionsInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    email?: StringFieldUpdateOperationsInput | string
    emailVerified?: BoolFieldUpdateOperationsInput | boolean
    image?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    accounts?: AccountUpdateManyWithoutUserNestedInput
  }

  export type UserUncheckedUpdateWithoutSessionsInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    email?: StringFieldUpdateOperationsInput | string
    emailVerified?: BoolFieldUpdateOperationsInput | boolean
    image?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    accounts?: AccountUncheckedUpdateManyWithoutUserNestedInput
  }

  export type UserCreateWithoutAccountsInput = {
    id: string
    name: string
    email: string
    emailVerified?: boolean
    image?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    sessions?: SessionCreateNestedManyWithoutUserInput
  }

  export type UserUncheckedCreateWithoutAccountsInput = {
    id: string
    name: string
    email: string
    emailVerified?: boolean
    image?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    sessions?: SessionUncheckedCreateNestedManyWithoutUserInput
  }

  export type UserCreateOrConnectWithoutAccountsInput = {
    where: UserWhereUniqueInput
    create: XOR<UserCreateWithoutAccountsInput, UserUncheckedCreateWithoutAccountsInput>
  }

  export type UserUpsertWithoutAccountsInput = {
    update: XOR<UserUpdateWithoutAccountsInput, UserUncheckedUpdateWithoutAccountsInput>
    create: XOR<UserCreateWithoutAccountsInput, UserUncheckedCreateWithoutAccountsInput>
    where?: UserWhereInput
  }

  export type UserUpdateToOneWithWhereWithoutAccountsInput = {
    where?: UserWhereInput
    data: XOR<UserUpdateWithoutAccountsInput, UserUncheckedUpdateWithoutAccountsInput>
  }

  export type UserUpdateWithoutAccountsInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    email?: StringFieldUpdateOperationsInput | string
    emailVerified?: BoolFieldUpdateOperationsInput | boolean
    image?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    sessions?: SessionUpdateManyWithoutUserNestedInput
  }

  export type UserUncheckedUpdateWithoutAccountsInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    email?: StringFieldUpdateOperationsInput | string
    emailVerified?: BoolFieldUpdateOperationsInput | boolean
    image?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    sessions?: SessionUncheckedUpdateManyWithoutUserNestedInput
  }

  export type SessionCreateManyUserInput = {
    id: string
    expiresAt: Date | string
    token: string
    createdAt?: Date | string
    updatedAt?: Date | string
    ipAddress?: string | null
    userAgent?: string | null
  }

  export type AccountCreateManyUserInput = {
    id: string
    accountId: string
    providerId: string
    accessToken?: string | null
    refreshToken?: string | null
    idToken?: string | null
    accessTokenExpiresAt?: Date | string | null
    refreshTokenExpiresAt?: Date | string | null
    scope?: string | null
    password?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type SessionUpdateWithoutUserInput = {
    id?: StringFieldUpdateOperationsInput | string
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    token?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    ipAddress?: NullableStringFieldUpdateOperationsInput | string | null
    userAgent?: NullableStringFieldUpdateOperationsInput | string | null
  }

  export type SessionUncheckedUpdateWithoutUserInput = {
    id?: StringFieldUpdateOperationsInput | string
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    token?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    ipAddress?: NullableStringFieldUpdateOperationsInput | string | null
    userAgent?: NullableStringFieldUpdateOperationsInput | string | null
  }

  export type SessionUncheckedUpdateManyWithoutUserInput = {
    id?: StringFieldUpdateOperationsInput | string
    expiresAt?: DateTimeFieldUpdateOperationsInput | Date | string
    token?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    ipAddress?: NullableStringFieldUpdateOperationsInput | string | null
    userAgent?: NullableStringFieldUpdateOperationsInput | string | null
  }

  export type AccountUpdateWithoutUserInput = {
    id?: StringFieldUpdateOperationsInput | string
    accountId?: StringFieldUpdateOperationsInput | string
    providerId?: StringFieldUpdateOperationsInput | string
    accessToken?: NullableStringFieldUpdateOperationsInput | string | null
    refreshToken?: NullableStringFieldUpdateOperationsInput | string | null
    idToken?: NullableStringFieldUpdateOperationsInput | string | null
    accessTokenExpiresAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    refreshTokenExpiresAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    scope?: NullableStringFieldUpdateOperationsInput | string | null
    password?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type AccountUncheckedUpdateWithoutUserInput = {
    id?: StringFieldUpdateOperationsInput | string
    accountId?: StringFieldUpdateOperationsInput | string
    providerId?: StringFieldUpdateOperationsInput | string
    accessToken?: NullableStringFieldUpdateOperationsInput | string | null
    refreshToken?: NullableStringFieldUpdateOperationsInput | string | null
    idToken?: NullableStringFieldUpdateOperationsInput | string | null
    accessTokenExpiresAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    refreshTokenExpiresAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    scope?: NullableStringFieldUpdateOperationsInput | string | null
    password?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type AccountUncheckedUpdateManyWithoutUserInput = {
    id?: StringFieldUpdateOperationsInput | string
    accountId?: StringFieldUpdateOperationsInput | string
    providerId?: StringFieldUpdateOperationsInput | string
    accessToken?: NullableStringFieldUpdateOperationsInput | string | null
    refreshToken?: NullableStringFieldUpdateOperationsInput | string | null
    idToken?: NullableStringFieldUpdateOperationsInput | string | null
    accessTokenExpiresAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    refreshTokenExpiresAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    scope?: NullableStringFieldUpdateOperationsInput | string | null
    password?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }



  /**
   * Batch Payload for updateMany & deleteMany & createMany
   */

  export type BatchPayload = {
    count: number
  }

  /**
   * DMMF
   */
  export const dmmf: runtime.BaseDMMF
}