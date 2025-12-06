import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const AddCommentSchema = z.object({
  message: z
    .string()
    .min(1, 'Message cannot be empty')
    .max(1000, 'Message too long')
    .transform((val) => val.trim()),
});

export const AddLockSchema = z.object({
  reason: z
    .string()
    .min(1, 'Lock reason cannot be empty')
    .max(500, 'Lock reason too long')
    .transform((val) => val.trim()),
});

export class AddCommentDTO extends createZodDto(AddCommentSchema) {}
export class AddLockDTO extends createZodDto(AddLockSchema) {}
