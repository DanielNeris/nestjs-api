import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const CreateAccountSchema = z.object({
  customerId: z.number().int().positive('Customer ID must be positive'),
  initialDeposit: z
    .number()
    .min(0, 'Initial deposit must be greater than or equal to 0')
    .max(999999999.99, 'Initial deposit exceeds maximum limit'),
});

export const AddCommentSchema = z.object({
  comment: z
    .string()
    .min(1, 'Comment cannot be empty')
    .max(1000, 'Comment too long')
    .transform((val) => val.trim()),
});

export const AddLockSchema = z.object({
  reason: z
    .string()
    .min(1, 'Lock reason cannot be empty')
    .max(500, 'Lock reason too long')
    .transform((val) => val.trim()),
});

export class CreateAccountDTO extends createZodDto(CreateAccountSchema) {}
export class AddCommentDTO extends createZodDto(AddCommentSchema) {}
export class AddLockDTO extends createZodDto(AddLockSchema) {}
