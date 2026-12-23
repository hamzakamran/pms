import { existsSync } from 'node:fs';
import { emailSchema } from '@pms/shared';
import { z } from 'zod';

if (existsSync('.env')) process.loadEnvFile('.env');

const result = z
  .object({
    NODE_ENV: z.enum(['development', 'production']).default('development'),
    PORT: z.coerce.number().int().default(4000),
    MONGODB_URI: z.string().regex(/^mongodb(\+srv)?:\/\//, 'must be a MongoDB connection string'),
    GOOGLE_CLIENT_ID: z.string().min(1, 'is required'),
    APP_ORIGIN: z.url().transform((url) => new URL(url).origin),
    FIRST_ADMIN_EMAIL: emailSchema,
  })
  .safeParse(process.env);

if (!result.success) {
  console.error('Invalid environment settings (see apps/api/.env.example):');
  for (const issue of result.error.issues) {
    console.error(`  ${issue.path.join('.')}: ${issue.message}`);
  }
  process.exit(1);
}

export const env = result.data;
export const isProduction = env.NODE_ENV === 'production';
