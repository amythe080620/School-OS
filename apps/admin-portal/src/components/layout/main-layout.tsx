import type { ReactNode } from "react";
import { AuthProvider } from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { ThemeProvider } from "@/components/theme-provider";
import { ToastProvider } from "@/components/ui/toast";

/**
 * Main Layout (Task 1.10) — formalizes the provider wrapping already
 * established in app/layout.tsx (Task 1.7's AuthProvider, Task 1.9's
 * ThemeProvider) into a reusable component, extended with ToastProvider
 * (this task). Every future Portal app built after admin-portal wraps
 * its own root layout in this same composition - "every future page must
 * plug into this layout without modification" (Task 1.10's objective)
 * is satisfied by extracting this now rather than leaving the
 * composition inline in app/layout.tsx where a second Portal couldn't
 * reuse it without copy-pasting.
 */
export function MainLayout({ children }: { children: ReactNode }) {
  const apiBaseUrl = getClientEnv().NEXT_PUBLIC_APP_URL;

  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider apiBaseUrl={apiBaseUrl}>{children}</AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
