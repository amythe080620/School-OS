"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@school-os/api-client";
import { passwordResetConfirmSchema } from "@school-os/shared-validation";
import { AuthLayout } from "@/components/ui/card";
import { Input, Label, FieldError } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

/**
 * Reset Password screen — reached via the link Supabase emails
 * (which establishes a short-lived recovery session before the user
 * lands here, per Supabase Auth's standard password-recovery flow).
 */
export default function ResetPasswordPage() {
  const { client } = useAuth();
  const router = useRouter();
  const [newPassword, setNewPassword] = useState("");
  const [fieldError, setFieldError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    const parsed = passwordResetConfirmSchema.safeParse({ newPassword });
    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message);
      return;
    }
    setFieldError(undefined);
    setIsSubmitting(true);

    try {
      await client.confirmPasswordReset({ newPassword });
      setSuccess(true);
      setTimeout(() => router.push("/login"), 2000);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "This link has expired or already been used.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Set a new password"
      subtitle="Minimum 12 characters (09_SECURITY_GUIDE.md Section 9)."
    >
      {success ? (
        <p role="status" className="text-sm text-green-700">
          Password updated. Redirecting you to sign in…
        </p>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          {formError && (
            <p
              role="alert"
              className="border-danger/25 bg-danger-soft text-danger mb-4 rounded-xl border p-3 text-sm"
            >
              {formError}
            </p>
          )}
          <div className="mb-6">
            <Label htmlFor="newPassword">New password</Label>
            <Input
              id="newPassword"
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              aria-invalid={Boolean(fieldError)}
              aria-describedby={fieldError ? "password-error" : undefined}
            />
            <FieldError id="password-error" message={fieldError} />
          </div>
          <Button type="submit" isLoading={isSubmitting}>
            Update password
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
