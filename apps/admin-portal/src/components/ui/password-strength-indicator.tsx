"use client";

/**
 * Password Strength Indicator (Task 1.9).
 *
 * Purely client-side, real-time UX feedback (05_UI_UX_DESIGN_SYSTEM.md
 * Section 18). The authoritative minimum (12 characters,
 * 09_SECURITY_GUIDE.md Section 9) is enforced server-side by Zod schemas
 * regardless of what this component displays.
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

const STRENGTH_SEGMENTS: Record<PasswordStrength, number> = {
  "too-short": 1,
  weak: 1,
  fair: 2,
  strong: 4,
};

const STRENGTH_COLOR: Record<PasswordStrength, string> = {
  "too-short": "bg-danger",
  weak: "bg-danger",
  fair: "bg-warning",
  strong: "bg-success",
};

export function PasswordStrengthIndicator({ password }: { password: string }) {
  if (!password) return null;

  const strength = evaluatePasswordStrength(password);
  const filled = STRENGTH_SEGMENTS[strength];

  return (
    <div className="mt-2.5" aria-live="polite">
      <div className="grid grid-cols-4 gap-1.5">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className={`h-1.5 rounded-full transition-colors duration-300 ${
              i < filled ? STRENGTH_COLOR[strength] : "bg-surface-3"
            }`}
          />
        ))}
      </div>
      <p className="text-ink-2 mt-1.5 text-xs font-medium">{STRENGTH_LABEL[strength]}</p>
    </div>
  );
}
