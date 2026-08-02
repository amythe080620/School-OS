"use client";

import { useAuth } from "@school-os/api-client";

/**
 * Welcome Area (Task 1.10's Dashboard Shell). Real greeting using the
 * caller's own resolved identity (Task 1.7's AuthProvider) - no
 * fabricated content.
 */
export function WelcomeArea() {
  const { state } = useAuth();

  if (state.status !== "authenticated") return null;

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <div className="mb-6">
      <h1 className="text-xl font-semibold text-neutral-900">
        {greeting}, {state.session.userEmail.split("@")[0]}
      </h1>
      <p className="text-sm text-neutral-600">Welcome back to School OS.</p>
    </div>
  );
}
