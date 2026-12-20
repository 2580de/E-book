import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "Back-end/prisma/schema.prisma",
  migrations: {
    path: "Back-end/prisma/migrations",
  },
  datasource: {
    // Prisma CLI uses the direct Supabase connection; app runtime uses pooled DATABASE_URL.
    url: env("DIRECT_URL"),
  },
});
