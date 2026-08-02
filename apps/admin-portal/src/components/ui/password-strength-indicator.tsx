"use client";

/**
 * Password Strength Indicator (Task 1.9).
 *
 * Purely client-side, real-time UX feedback (05_UI_UX_DESIGN_SYSTEM.md
 * Section 18's Input Validation UX: "the earliest possible signal").
 * The actual, authoritative minimum (12 characters,
 * 09_SECURITY_GUIDE.md Section 9) is enforced server-side by Zod schemas
 * (packages/shared-validation) regardless of what this component
 * displays - this is feedback, not the security boundary, the same
 * client-vs-server distinction already established for RequireAuth/
 * RequirePermissionPage in Tasks 1.7-1.8.
 */

export type PasswordStrength = "too-short" | "weak" | "fair" | "strong";

export function evaluatePasswordStrength(password: string): PasswordStrength {
  if (password.length < 12) return "too-short";

  let score = 0;
  if (/[a-z]/.test(password)) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^a-zA-Z0-9]/.test(password)) score++;
  if (password.length >= 16) score++;

  if (score <= 2) return "weak";
  if (score <= 3) return "fair";
  return "strong";
}

const STRENGTH_LABEL: Record<PasswordStrength, string> = {
  "too-short": "Too short (minimum 12 characters)",
  weak: "Weak",
  fair: "Fair",
  strong: "Strong",
};

const STRENGTH_COLOR: Record<PasswordStrength, string> = {
  "too-short": "bg-red-500",
  weak: "bg-red-500",
  fair: "bg-amber-500",
  strong: "bg-green-600",
};

const STRENGTH_WIDTH: Record<PasswordStrength, string> = {
  "too-short": "w-1/4",
  weak: "w-1/4",
  fair: "w-2/4",
  strong: "w-full",
};

export function PasswordStrengthIndicator({ password }: { password: string }) {
  if (!password) return null;

  const strength = evaluatePasswordStrength(password);

  return (
    <div className="mt-2" aria-live="polite">
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-200">
        <div
          className={`h-full rounded-full transition-all ${STRENGTH_COLOR[strength]} ${STRENGTH_WIDTH[strength]}`}
        />
      </div>
      <p className="mt-1 text-xs text-neutral-600">{STRENGTH_LABEL[strength]}</p>
    </div>
  );
}
