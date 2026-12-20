import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "Back-end/prisma/schema.prisma",
  migrations: {
    path: "Back-end/prisma/migrations",
  },
  datasource: {
    // Generate can run during Vercel builds without database credentials.
    // Database introspection/migrations should use DIRECT_URL when configured.
    url: process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? "postgresql://postgres:postgres@127.0.0.1:5432/bookhub",
  },
});
