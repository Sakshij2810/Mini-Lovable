// backend/lib/env.ts

import { z } from "zod";

const envSchema = z.object({
  // Server
  PORT: z.coerce.number().default(8000),
  NODE_ENV: z
    .enum(["development", "production", "test", "dev"])
    .default("development"),
  FRONTEND_URL: z.string().url(),
  MEDIA_STORAGE_DIR: z.string().optional(),
  MEDIA_THUMBNAIL_DIR: z.string().optional(),

  // Authentication
  JWT_SECRET: z.string().min(1),

  // Database
  DATABASE_URL: z.string().min(1),
  PGSSL: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),

  // Redis
  REDIS_URL: z.string().url(),
  E2B_API_KEY: z.string().min(1).optional(),
});

export const env = envSchema.parse(process.env);
