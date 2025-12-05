import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const SignUpSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.email('Invalid email format'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const SignInSchema = z.object({
  email: z.email('Invalid email format'),
  password: z.string().min(1, 'Password is required'),
});

export class SignUpDTO extends createZodDto(SignUpSchema) {}
export class SignInDTO extends createZodDto(SignInSchema) {}
