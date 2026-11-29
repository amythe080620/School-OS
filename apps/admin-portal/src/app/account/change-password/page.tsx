"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { RequireAuth, createProfileApiClient } from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { Card } from "@/components/ui/card";
import { Input, Label, FieldError } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { PasswordStrengthIndicator } from "@/components/ui/password-strength-indicator";

export default function ChangePasswordPage() {
  return (
    <RequireAuth>
      <ChangePasswordContent />
    </RequireAuth>
  );
}

function ChangePasswordContent() {
  const [client] = useState(() => createProfileApiClient(getClientEnv().NEXT_PUBLIC_APP_URL));
  const [newPassword, setNewPassword] = useState("");
  const [fieldError, setFieldError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (newPassword.length < 12) {
      setFieldError("Password must be at least 12 characters.");
      return;
    }
    setFieldError(undefined);
    setIsSubmitting(true);

    try {
      await client.changePassword(newPassword);
      setSuccess(true);
      setNewPassword("");
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not change password.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-6 sm:px-6 lg:py-8">
      <h1 className="page-title mb-6">Change Password</h1>
      <Card>
        {success ? (
          <p role="status" className="text-sm text-green-700">
            Password changed successfully.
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
            <div className="mb-2">
              <Label htmlFor="newPassword">New password</Label>
              <Input
                id="newPassword"
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                aria-invalid={Boolean(fieldError)}
                aria-describedby={fieldError ? "newPassword-error" : undefined}
              />
              <FieldError id="newPassword-error" message={fieldError} />
            </div>
            <PasswordStrengthIndicator password={newPassword} />
            <Button type="submit" isLoading={isSubmitting} className="mt-6">
              Update password
            </Button>
          </form>
        )}
        <Link href="/account" className="mt-4 block text-center text-sm text-neutral-600 underline">
          Back to My Account
        </Link>
      </Card>
    </div>
  );
}
