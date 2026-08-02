"use client";

import { useEffect } from "react";
import { ErrorPage } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";

/**
 * 500 / generic error boundary (Task 1.10 "Error Routes"). Next.js's
 * error.tsx convention - must be a Client Component, catches any
 * uncaught rendering/runtime error in the route segment tree below it.
 *
 * Never renders the raw error message to the user
 * (04_API_STANDARDS.md Section 7 / 09_SECURITY_GUIDE.md Section 3's
 * non-disclosure principle, applied here to client-side errors too) -
 * logs it for diagnosis, shows only generic copy.
 */
export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[admin-portal] Unhandled error:", error);
  }, [error]);

  return (
    <ErrorPage
      code="500"
      title="Something went wrong"
      message="An unexpected error occurred. Please try again."
      action={
        <Button type="button" onClick={reset}>
          Try again
        </Button>
      }
    />
  );
}
