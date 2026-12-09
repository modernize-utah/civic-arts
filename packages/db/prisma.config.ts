import "dotenv/config";
import { definePrismaConfig } from "prisma/config";
import { defineConfig as ormConfig, postgres17, postgresDriver } from "@prisma/orm-postgres/config";
import citext from "@prisma/orm-postgres-contrib/citext/control";

export default definePrismaConfig({
  parent: false,
  orm: ormConfig({
    contract: {
      path: "./prisma/schema/*.prisma",
      requiredCapabilities: [...postgres17, ...postgresDriver],
    },
    output: "./src/generated",
    extensions: [citext],
    migrations: {
      dir: "./migrations",
    },
    db: {
      connection: process.env.DATABASE_URL ?? "",
    },
  }),
});
