"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@school-os/api-client";
import { loginRequestSchema } from "@school-os/shared-validation";
import { AuthLayout } from "@/components/ui/card";
import { Input, Label, FieldError } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

/**
 * Login screen (Task 1.7). Email/Password login with "Remember Me".
 * Magic Link is offered as an alternative below the form (Task 1.7
 * "Magic Link Login").
 */
export default function LoginPage() {
  const { login, client } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [magicLinkSent, setMagicLinkSent] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    const parsed = loginRequestSchema.safeParse({ email, password, rememberMe });
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        errors[String(issue.path[0])] = issue.message;
      }
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setIsSubmitting(true);

    const result = await login(email, password, rememberMe);
    setIsSubmitting(false);

    if (!result.success) {
      setFormError(result.message);
    } else {
      // Dashboard now exists (Task 1.10) - the "future task's concern"
      // this comment previously deferred is this task.
      router.push("/dashboard");
    }
  }

  async function handleMagicLink() {
    if (!email) {
      setFieldErrors({ email: "Enter your email first to receive a magic link." });
      return;
    }
    setIsSubmitting(true);
    try {
      await client.requestMagicLink({ email });
      setMagicLinkSent(true);
    } catch {
      setFormError("Could not send a magic link right now. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthLayout title="Sign in" subtitle="School OS Admin Portal">
      {magicLinkSent ? (
        <p role="status" className="text-sm text-neutral-700">
          Check <strong>{email}</strong> for a magic sign-in link.
        </p>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          {formError && (
            <p role="alert" className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">
              {formError}
            </p>
          )}

          <div className="mb-4">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? "email-error" : undefined}
            />
            <FieldError id="email-error" message={fieldErrors.email} />
          </div>

          <div className="mb-4">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={fieldErrors.password ? "password-error" : undefined}
            />
            <FieldError id="password-error" message={fieldErrors.password} />
          </div>

          <div className="mb-6 flex items-center justify-between">
            <label className="flex items-center gap-2 text-sm text-neutral-700">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4"
              />
              Remember me
            </label>
            <Link href="/forgot-password" className="text-sm text-neutral-600 underline">
              Forgot password?
            </Link>
          </div>

          <Button type="submit" isLoading={isSubmitting}>
            Sign in
          </Button>

          <Button
            type="button"
            variant="tertiary"
            className="mt-2"
            onClick={handleMagicLink}
            disabled={isSubmitting}
          >
            Email me a magic link instead
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
