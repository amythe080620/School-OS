"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@school-os/api-client";
import { loginRequestSchema } from "@school-os/shared-validation";
import { AuthLayout } from "@/components/ui/card";
import { Input, Label, FieldError } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  IconAlert,
  IconArrowRight,
  IconEye,
  IconEyeOff,
  IconLock,
  IconMail,
  IconSparkles,
} from "@/components/ui/icons";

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
  const [showPassword, setShowPassword] = useState(false);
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
    <AuthLayout title="Welcome back" subtitle="Sign in to your School OS admin portal">
      {magicLinkSent ? (
        <div role="status" className="flex flex-col items-center gap-3 py-4 text-center">
          <span className="bg-success-soft text-success flex h-14 w-14 items-center justify-center rounded-2xl">
            <IconMail size={26} />
          </span>
          <p className="text-ink text-base font-bold">Check your inbox</p>
          <p className="text-ink-2 text-sm">
            We sent a magic sign-in link to <strong className="text-ink">{email}</strong>.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          {formError && (
            <p
              role="alert"
              className="border-danger/25 bg-danger-soft text-danger mb-5 flex items-start gap-2 rounded-xl border p-3 text-sm"
            >
              <IconAlert size={17} className="mt-px shrink-0" />
              {formError}
            </p>
          )}

          <div className="mb-4">
            <Label htmlFor="email">Email</Label>
            <div className="group relative">
              <IconMail
                size={17}
                className="text-ink-3 group-focus-within:text-brand pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 transition-colors"
              />
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@school.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? "email-error" : undefined}
                className="h-12 pl-10"
              />
            </div>
            <FieldError id="email-error" message={fieldErrors.email} />
          </div>

          <div className="mb-4">
            <div className="flex items-center justify-between">
              <Label htmlFor="password">Password</Label>
              <Link
                href="/forgot-password"
                className="text-brand-ink mb-1.5 text-[13px] font-semibold hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <div className="group relative">
              <IconLock
                size={17}
                className="text-ink-3 group-focus-within:text-brand pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 transition-colors"
              />
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={fieldErrors.password ? "password-error" : undefined}
                className="h-12 pr-11 pl-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="text-ink-3 hover:bg-surface-3 hover:text-ink absolute top-1/2 right-1.5 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg transition"
              >
                {showPassword ? <IconEyeOff size={18} /> : <IconEye size={18} />}
              </button>
            </div>
            <FieldError id="password-error" message={fieldErrors.password} />
          </div>

          <label className="text-ink-2 mb-6 flex w-fit cursor-pointer items-center gap-2.5 text-sm font-medium select-none">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 cursor-pointer rounded"
            />
            Keep me signed in
          </label>

          <Button type="submit" isLoading={isSubmitting} className="h-12 text-[15px]">
            Sign in
            <IconArrowRight size={18} />
          </Button>

          <div className="text-ink-3 my-5 flex items-center gap-3 text-xs font-semibold tracking-wider uppercase">
            <span className="bg-line h-px flex-1" />
            or
            <span className="bg-line h-px flex-1" />
          </div>

          <Button
            type="button"
            variant="secondary"
            className="h-12"
            onClick={handleMagicLink}
            disabled={isSubmitting}
          >
            <IconSparkles size={17} className="text-brand-ink" />
            Email me a magic link
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
