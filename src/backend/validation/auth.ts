import { z } from 'zod';

export const emailSchema = z.string().trim().toLowerCase().email().max(254);
export const passwordSchema = z
  .string()
  .min(8, 'Use at least 8 characters.')
  .refine(
    (value) => Buffer.byteLength(value, 'utf8') <= 72,
    'Password must be at most 72 UTF-8 bytes.',
  );
export const registerSchema = z
  .object({
    name: z.string().trim().min(2).max(80),
    email: emailSchema,
    password: passwordSchema,
  })
  .strict();
export const loginSchema = z.object({ email: emailSchema, password: passwordSchema }).strict();
export const emailRequestSchema = z.object({ email: emailSchema }).strict();
export const verifyOtpSchema = z
  .object({
    email: emailSchema,
    otp: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code.'),
  })
  .strict();
export const registrationVerifySchema = verifyOtpSchema
  .extend({ password: passwordSchema })
  .strict();
export const resetPasswordSchema = verifyOtpSchema.extend({ password: passwordSchema }).strict();
export const changePasswordSchema = z
  .object({ current: passwordSchema, password: passwordSchema })
  .strict();
export const profileSchema = z
  .object({
    name: z.string().trim().min(2).max(80),
    displayName: z.string().trim().max(80),
    phone: z
      .string()
      .trim()
      .max(25)
      .regex(/^[+\d\s()-]*$/),
    city: z.string().trim().max(80),
    province: z.string().trim().max(80),
  })
  .strict();
