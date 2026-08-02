import Link from "next/link";
import { ErrorPage } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";

/**
 * 404 (Task 1.10 "Error Routes"). Next.js's not-found.tsx convention -
 * automatically rendered for any unmatched route.
 */
export default function NotFound() {
  return (
    <ErrorPage
      code="404"
      title="Page not found"
      message="The page you're looking for doesn't exist or has moved."
      action={
        <Link href="/dashboard">
          <Button type="button">Go to Dashboard</Button>
        </Link>
      }
    />
  );
}
