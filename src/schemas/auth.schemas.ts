import { z } from 'zod/v4';

const emailError = 'Please provide a valid email address.';
const emailSchema = z.string({ error: emailError }).trim().email({ error: emailError });

const basePasswordSchema = z
  .string({ error: 'Password must be a string' })
  .min(6, { error: 'Password must be at least 12 characters.' })
  .max(512, { error: 'The length of this Password is excessive.' });

const serviceSchema = z.string().max(128).optional(); // hae?

export const userBaseSchema = z
  .object(
    {
      email: emailSchema,
      password: basePasswordSchema
        .regex(/[a-z]/, { error: 'Password must include at least one lowercase letter.' })
        .regex(/[A-Z]/, { error: 'Password must include at least one uppercase letter.' })
        .regex(/[0-9]/, { error: 'Password must include at least one number.' })
        .regex(/[!@#$%^&*()_+\-=\[\]{}|;:'",.<>/?`~]/, {
          error: 'Password must include at least one special character'
        }),
      firstName: z.string().min(1).max(50).optional(),
      lastName: z.string().min(1).max(50).optional()
    }
  ).strict();

export const registerSchema = userBaseSchema
  .extend({
    confirmPassword: z.string()
  })
  .refine(data => data.password === data.confirmPassword, {
    error: "Passwords don't match"
  });

export const updateUserSchema = userBaseSchema.partial();

export const loginSchema = z.object({
  email: emailSchema,
  password: basePasswordSchema
});
