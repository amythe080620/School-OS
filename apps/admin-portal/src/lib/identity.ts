/**
 * Display helpers for the signed-in identity (header, sidebar, dashboard).
 */
const ROLE_LABELS: Record<string, string> = {
  super_admin: "Super Admin",
  school_owner: "School Owner",
  school_administrator: "School Administrator",
  branch_head: "Branch Head",
  teacher: "Teacher",
  non_teaching_staff: "Staff",
  student: "Student",
  parent: "Parent",
};

export function roleLabel(isSuperAdmin: boolean, roles: string[]): string {
  if (isSuperAdmin) return "Super Admin";
  const first = roles[0];
  if (!first) return "Member";
  return ROLE_LABELS[first] ?? first.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

/** "amythe7@gmail.com" -> "Amythe7" */
export function displayName(email: string): string {
  const local = email.split("@")[0] ?? email;
  const cleaned = local.replace(/[._-]+/g, " ").trim();
  return cleaned.replace(/\b\w/g, (c) => c.toUpperCase()) || email;
}

/** "Rajesh Mehta" -> "RM", "Amythe7" -> "A" */
export function initialsFromName(name: string): string {
  const [first, second] = name.split(" ").filter(Boolean);
  const letters = first && second ? `${first.charAt(0)}${second.charAt(0)}` : name.charAt(0);
  return letters.toUpperCase();
}

export function initials(email: string): string {
  return initialsFromName(displayName(email));
}
