"use client";

import Link from "next/link";
import { AuthLayout } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

/**
 * Session Expired screen (Task 1.7). Reached when a protected data fetch
 * returns AUTH_SESSION_EXPIRED and the calling screen redirects here,
 * rather than silently failing or showing a raw error
 * (05_UI_UX_DESIGN_SYSTEM.md Section 31: Error States always provide a
 * clear next step).
 */
export default function SessionExpiredPage() {
  return (
    <AuthLayout
      title="Your session has expired"
      subtitle="For your security, please sign in again."
    >
      <Link href="/login">
        <Button type="button">Sign in again</Button>
      </Link>
    </AuthLayout>
  );
}
