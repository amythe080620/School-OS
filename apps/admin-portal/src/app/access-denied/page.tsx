"use client";

import Link from "next/link";
import { useAuth } from "@school-os/api-client";
import { AuthLayout } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

/**
 * Access Denied screen (Task 1.8) — reached when AUTHZ_PERMISSION_DENIED
 * is returned, or when a client-side RequirePermissionPage
 * (packages/api-client/src/permission-guard.tsx) redirects here.
 *
 * Distinct from Task 1.7's Unauthorized screen (AUTH_TENANT_UNRESOLVED -
 * "your account isn't resolved to any active tenant at all"). This screen
 * is for a different, more common case: the user IS authenticated, IS
 * tenant-resolved, but their Role/Permission Group set doesn't include
 * the specific permission this page/action requires. Two distinct
 * failure reasons get two distinct screens with distinct, accurate
 * copy - reusing Unauthorized's copy here would be misleading (it
 * currently reads "You don't have permission," which is coincidentally
 * close, but the underlying cause and any future remediation guidance
 * differ enough to warrant its own screen, per Task 1.8's explicit
 * "Access Denied Screen" deliverable being separate from "Unauthorized
 * Screen").
 */
export default function AccessDeniedPage() {
  const { logout } = useAuth();

  return (
    <AuthLayout
      title="Access denied"
      subtitle="Your account doesn't have permission to view this page or perform this action."
    >
      <div className="space-y-2">
        <p className="text-sm text-neutral-600">
          If you believe this is a mistake, contact your School Administrator to request access.
        </p>
        <Link href="/login">
          <Button type="button" variant="secondary">
            Return to sign in
          </Button>
        </Link>
        <Button type="button" variant="tertiary" onClick={() => void logout()}>
          Sign out
        </Button>
      </div>
    </AuthLayout>
  );
}
