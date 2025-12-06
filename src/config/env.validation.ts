import { z } from 'zod';

export const envValidationSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),
  PORT: z.coerce.number().default(3000),
  DATABASE_URL: z.url(),
  REDIS_HOST: z.string().default('localhost'),
  REDIS_PORT: z.coerce.number().default(6379),
});

export type EnvConfig = z.infer<typeof envValidationSchema>;

// Create a validation function compatible with NestJS ConfigModule
export function validateEnv(config: Record<string, unknown>) {
  const result = envValidationSchema.safeParse(config);
  if (!result.success) {
    throw new Error(
      `Environment validation failed: ${result.error.issues.map((e) => `${e.path.join('.')}: ${e.message}`).join(', ')}`,
    );
  }
  return result.data;
}
