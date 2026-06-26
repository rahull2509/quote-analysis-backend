// -------------------------------------------------
// Environment configuration with Zod validation.
// The app fails fast at boot if required env vars are missing.
// -------------------------------------------------

import { z } from 'zod';
import dotenv from 'dotenv';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  FASTAPI_BASE_URL: z.string().url().default('http://localhost:8000'),
  FASTAPI_TIMEOUT: z.coerce.number().int().positive().default(5000),
  FASTAPI_RETRY_ATTEMPTS: z.coerce.number().int().min(0).default(3),
  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'http', 'debug']).default('info'),
  LOG_DIR: z.string().default('logs'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid environment variables:');
  console.error(parsed.error.format());
  process.exit(1);
}

export const env = Object.freeze(parsed.data);

export type Env = z.infer<typeof envSchema>;
