// backend/lib/env.ts

import { z } from "zod";

const envSchema = z.object({
  BUN_PUBLIC_BACKEND_URL: z.string().url(),
  BUN_PUBLIC_FIREBASE_APIKEY: z.string().min(1),
});

export const env = envSchema.parse({
  BUN_PUBLIC_BACKEND_URL: process.env.BUN_PUBLIC_BACKEND_URL,
  BUN_PUBLIC_FIREBASE_APIKEY: process.env.BUN_PUBLIC_FIREBASE_APIKEY,
});
