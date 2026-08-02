"use client";

import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";
import { AuthLayout } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

/**
 * Verify Email screen — the redirect target of apps/api's
 * /v1/auth/verify-email Route Handler (status=success|failed|invalid
 * query param).
 */
function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const status = searchParams.get("status") ?? "pending";

  if (status === "success") {
    return (
      <AuthLayout title="Email verified">
        <p role="status" className="mb-6 text-sm text-green-700">
          Your email has been verified. You can now sign in.
        </p>
        <Link href="/login">
          <Button type="button">Continue to sign in</Button>
        </Link>
      </AuthLayout>
    );
  }

  if (status === "failed" || status === "invalid") {
    return (
      <AuthLayout title="Verification link invalid">
        <p role="alert" className="mb-6 text-sm text-red-700">
          This verification link has expired or is invalid. Request a new one from the sign-in
          screen.
        </p>
        <Link href="/login">
          <Button type="button" variant="secondary">
            Back to sign in
          </Button>
        </Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Check your email">
      <p className="text-sm text-neutral-700">
        We&apos;ve sent a verification link to your email address. Click it to activate your
        account.
      </p>
    </AuthLayout>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={null}>
      <VerifyEmailContent />
    </Suspense>
  );
}
