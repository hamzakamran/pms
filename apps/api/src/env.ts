import { existsSync } from 'node:fs';
import { emailSchema } from '@pms/shared';
import { z } from 'zod';

if (existsSync('.env')) process.loadEnvFile('.env');

const blankAsMissing = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === '' ? undefined : value), schema.optional());

const result = z
  .object({
    NODE_ENV: z.enum(['development', 'production']).default('development'),
    PORT: z.coerce.number().int().default(4000),
    MONGODB_URI: z.string().regex(/^mongodb(\+srv)?:\/\//, 'must be a MongoDB connection string'),
    GOOGLE_CLIENT_ID: z.string().min(1, 'is required'),
    APP_ORIGIN: z.url().transform((url) => new URL(url).origin),
    FIRST_ADMIN_EMAIL: emailSchema,
    // Decides which day it is for rent and lease dates.
    TIME_ZONE: z
      .string()
      .default('America/Chicago')
      .refine((zone) => {
        try {
          return Boolean(new Intl.DateTimeFormat('en-US', { timeZone: zone }));
        } catch {
          return false;
        }
      }, 'must be a time zone name such as America/Chicago'),
    // Optional: without these the API runs, but documents can't be uploaded or opened.
    R2_ENDPOINT: blankAsMissing(z.url().transform((url) => new URL(url).origin)),
    R2_BUCKET: blankAsMissing(z.string()),
    R2_ACCESS_KEY_ID: blankAsMissing(z.string()),
    R2_SECRET_ACCESS_KEY: blankAsMissing(z.string()),
    // Optional: without these the API runs, but the daily job can't send reminders.
    GMAIL_USER: blankAsMissing(emailSchema),
    // Google shows app passwords in groups of four, so the spaces are often copied too.
    GMAIL_APP_PASSWORD: blankAsMissing(z.string().transform((text) => text.replace(/\s/g, ''))),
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
