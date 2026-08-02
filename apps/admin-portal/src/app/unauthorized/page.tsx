"use client";

import Link from "next/link";
import { useAuth } from "@school-os/api-client";
import { AuthLayout } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

/**
 * Unauthorized screen (Task 1.7). Reached when a request returns
 * AUTH_TENANT_UNRESOLVED (or, in a future task once Roles/Permissions
 * exist, an authorization denial) - distinct from Session Expired: the
 * user IS authenticated, they simply aren't allowed to see this. Per
 * 09_SECURITY_GUIDE.md Section 5.4, this screen's copy is deliberately
 * generic and never reveals *why* access was denied.
 */
export default function UnauthorizedPage() {
  const { logout } = useAuth();

  return (
    <AuthLayout title="Access denied" subtitle="You don't have permission to view this page.">
      <div className="space-y-2">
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
