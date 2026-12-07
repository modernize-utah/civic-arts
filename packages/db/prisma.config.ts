import "dotenv/config";
import { definePrismaConfig } from "prisma/config";
import { defineConfig as ormConfig } from "@prisma/orm-postgres/config";
import citext from "@prisma/orm-postgres-contrib/citext/control";

export default definePrismaConfig({
  parent: false,
  orm: ormConfig({
    contract: "./prisma/schema/*.prisma",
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
