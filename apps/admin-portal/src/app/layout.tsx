import type { Metadata } from "next";
import { AuthProvider } from "@school-os/api-client";
import { getClientEnv } from "@school-os/config";
import { ThemeProvider } from "@/components/theme-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "School OS — Admin Portal",
  description: "School OS Admin Portal - Super Admin, School Owner/Administrator, Branch Head",
};

/**
 * Root layout — wraps every screen in AuthProvider (Task 1.7
 * "Authentication Provider") and ThemeProvider (Task 1.9, standalone from
 * AuthProvider since theme must apply pre-authentication too - see
 * theme-provider.tsx's docblock). apiBaseUrl currently equals the
 * Portal's own origin (NEXT_PUBLIC_APP_URL) since apps/api is not yet
 * deployed separately in Phase 1's local/Staging setup; a dedicated
 * NEXT_PUBLIC_API_URL is introduced when apps/api and Portal apps are
 * actually deployed to different origins (08_DEPLOYMENT_GUIDE.md's
 * per-environment model), tracked as a follow-up rather than guessed at
 * now.
 */
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const apiBaseUrl = getClientEnv().NEXT_PUBLIC_APP_URL;

  return (
    <html lang="en">
      <body>
        <ThemeProvider>
          <AuthProvider apiBaseUrl={apiBaseUrl}>{children}</AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
