import { redirect } from "next/navigation";

/**
 * Root route. Dashboard is explicitly out of scope for Task 1.7 - the
 * only sensible destination for "/" right now is the Login screen.
 */
export default function RootPage() {
  redirect("/login");
}
