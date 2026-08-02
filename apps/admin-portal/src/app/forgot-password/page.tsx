"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useAuth } from "@school-os/api-client";
import { passwordResetRequestSchema } from "@school-os/shared-validation";
import { AuthLayout } from "@/components/ui/card";
import { Input, Label, FieldError } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function ForgotPasswordPage() {
  const { client } = useAuth();
  const [email, setEmail] = useState("");
  const [fieldError, setFieldError] = useState<string | undefined>();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();

    const parsed = passwordResetRequestSchema.safeParse({ email });
    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message);
      return;
    }
    setFieldError(undefined);
    setIsSubmitting(true);
    try {
      await client.requestPasswordReset({ email });
    } finally {
      // Always shown, regardless of whether the account exists
      // (09_SECURITY_GUIDE.md Section 9's non-disclosure requirement for
      // password reset - the UI must not distinguish either).
      setSent(true);
      setIsSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter your email and we'll send you a reset link."
    >
      {sent ? (
        <p role="status" className="text-sm text-neutral-700">
          If an account exists for <strong>{email}</strong>, a reset link has been sent.
        </p>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          <div className="mb-6">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={Boolean(fieldError)}
              aria-describedby={fieldError ? "email-error" : undefined}
            />
            <FieldError id="email-error" message={fieldError} />
          </div>
          <Button type="submit" isLoading={isSubmitting}>
            Send reset link
          </Button>
        </form>
      )}
      <p className="mt-4 text-center text-sm text-neutral-600">
        <Link href="/login" className="underline">
          Back to sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
