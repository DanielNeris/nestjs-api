import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const CreateTransferSchema = z.object({
  fromAccountId: z.number().int().positive('From account ID must be positive'),
  toAccountId: z.number().int().positive('To account ID must be positive'),
  amount: z
    .number()
    .positive('Amount must be positive')
    .max(999999999.99, 'Amount exceeds maximum limit')
    .or(z.string().regex(/^\d+(\.\d{1,2})?$/))
    .transform((val) => (typeof val === 'string' ? parseFloat(val) : val)),
  idempotencyKey: z
    .string()
    .min(1, 'Idempotency key cannot be empty')
    .max(255, 'Idempotency key too long')
    .optional(),
  description: z
    .string()
    .max(500, 'Description too long')
    .optional()
    .transform((val) => val?.trim() || undefined),
});

export class CreateTransferDTO extends createZodDto(CreateTransferSchema) {}
