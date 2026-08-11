import type { Metadata } from "next";
import { MainLayout } from "@/components/layout/main-layout";
import "./globals.css";

export const metadata: Metadata = {
  title: "School OS — Admin Portal",
  description: "School OS Admin Portal - Super Admin, School Owner/Administrator, Branch Head",
};

/**
 * Root layout — wraps every screen in MainLayout (Task 1.10), which
 * itself composes ThemeProvider (Task 1.9), ToastProvider (Task 1.10),
 * and AuthProvider (Task 1.7) in the order each depends on the last.
 */
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <MainLayout>{children}</MainLayout>
      </body>
    </html>
  );
}
