import 'dotenv/config';
import { z } from 'zod';
import { DEFAULT_GAME_VERSION } from '../validators/common';

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5000),
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  FRONTEND_ORIGIN: z.string().trim().min(1).default('http://localhost:3000'),
  JSON_BODY_LIMIT: z.string().trim().min(1).default('100kb'),
  GAME_VERSION: z.string().trim().min(1).default(DEFAULT_GAME_VERSION),
  SUPABASE_URL: z.string().trim().url().optional(),
  SUPABASE_PUBLISHABLE_KEY: z.string().trim().min(1).optional(),
  SUPABASE_SECRET_KEY: z.string().trim().min(1).optional(),
});

export type Env = z.infer<typeof envSchema>;

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const formatted = parsed.error.flatten().fieldErrors;
  throw new Error(
    `Invalid environment configuration: ${JSON.stringify(formatted)}`,
  );
}

export const env: Env = Object.freeze(parsed.data);
