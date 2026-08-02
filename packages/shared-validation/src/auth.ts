import { z } from "zod";

/**
 * Auth request validation schemas.
 *
 * Defined once here, imported by apps/api's Route Handlers (server-side
 * enforcement) AND by every Portal's login/forgot-password/etc. forms
 * (client-side validation UX, 05_UI_UX_DESIGN_SYSTEM.md Section 18) - the
 * exact same rule is never re-implemented with drifting logic in two
 * places (04_API_STANDARDS.md Section 21, 06_DEVELOPMENT_RULES.md
 * Section 25).
 */

export const loginRequestSchema = z.object({
  email: z.string().email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
  rememberMe: z.boolean().optional().default(false),
});
export type LoginRequest = z.infer<typeof loginRequestSchema>;

export const magicLinkRequestSchema = z.object({
  email: z.string().email("Enter a valid email address."),
});
export type MagicLinkRequest = z.infer<typeof magicLinkRequestSchema>;

export const passwordResetRequestSchema = z.object({
  email: z.string().email("Enter a valid email address."),
});
export type PasswordResetRequest = z.infer<typeof passwordResetRequestSchema>;

/**
 * Minimum length matches 09_SECURITY_GUIDE.md Section 9's fixed policy
 * (12 characters, no arbitrary maximum) exactly - never redefined here.
 */
export const passwordResetConfirmSchema = z.object({
  newPassword: z.string().min(12, "Password must be at least 12 characters."),
});
export type PasswordResetConfirmRequest = z.infer<typeof passwordResetConfirmSchema>;
