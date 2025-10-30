import { z } from 'zod';

const configSchema = z.object({
  DATABASE_URL: z.string().min(1),
  PORT: z.string().transform(Number).default('3000'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
});

export const config = configSchema.parse({
  DATABASE_URL: process.env['DATABASE_URL'],
  PORT: process.env['PORT'],
  NODE_ENV: process.env['NODE_ENV'],
});

export type Config = z.infer<typeof configSchema>;
