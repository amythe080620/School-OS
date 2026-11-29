import {
  IconBell,
  IconBook,
  IconBuilding,
  IconCalendar,
  IconChart,
  IconClipboardCheck,
  IconDashboard,
  IconFileText,
  IconGraduation,
  IconGrid,
  IconKey,
  IconLayers,
  IconMegaphone,
  IconMonitor,
  IconNotebook,
  IconPresentation,
  IconReceipt,
  IconSchool,
  IconShield,
  IconSliders,
  IconUser,
  IconUsers,
  IconWallet,
  type IconComponent,
} from "@/components/ui/icons";

/**
 * Single source of truth for the admin navigation - consumed by the
 * desktop Sidebar, the Mobile Drawer, Mobile Bottom Nav and the header's
 * quick-jump search, so the four surfaces can no longer drift apart
 * (they previously each kept a hand-synced copy).
 *
 * requiredPermission mirrors exactly what the API enforces: list
 * endpoints for the academic/people setup are requireAuth-only
 * (tenant-scoped visibility), so those items carry no permission gate.
 */
export interface NavItem {
  label: string;
  href: string;
  icon: IconComponent;
  requiredPermission?: string;
  /** Extra words the quick-jump search should match. */
  keywords?: string;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Overview",
    items: [{ label: "Dashboard", href: "/dashboard", icon: IconDashboard, keywords: "home" }],
  },
  {
    label: "Organization",
    items: [
      { label: "Schools", href: "/schools", icon: IconSchool, keywords: "tenant institute" },
      { label: "Branches", href: "/branches", icon: IconBuilding, keywords: "campus" },
      {
        label: "Academic Sessions",
        href: "/academic-sessions",
        icon: IconCalendar,
        keywords: "year term",
      },
    ],
  },
  {
    label: "Academics",
    items: [
      { label: "Classes", href: "/classes", icon: IconLayers, keywords: "grade standard" },
      { label: "Sections", href: "/sections", icon: IconGrid, keywords: "division" },
      { label: "Subjects", href: "/subjects", icon: IconBook, keywords: "course" },
    ],
  },
  {
    label: "People",
    items: [
      { label: "Teachers", href: "/teachers", icon: IconPresentation, keywords: "staff faculty" },
      { label: "Students", href: "/students", icon: IconGraduation, keywords: "admission pupil" },
      { label: "Parents", href: "/parents", icon: IconUsers, keywords: "guardian" },
      {
        label: "Users",
        href: "/users",
        icon: IconShield,
        requiredPermission: "user:read",
        keywords: "roles access invite",
      },
    ],
  },
  {
    label: "Daily Operations",
    items: [
      {
        label: "Attendance",
        href: "/attendance",
        icon: IconClipboardCheck,
        requiredPermission: "attendance:read",
        keywords: "present absent",
      },
      {
        label: "Exams",
        href: "/exams",
        icon: IconFileText,
        requiredPermission: "exam:read",
        keywords: "marks results test",
      },
      {
        label: "Homework",
        href: "/homework",
        icon: IconNotebook,
        requiredPermission: "homework:read",
        keywords: "assignment",
      },
    ],
  },
  {
    label: "Communication",
    items: [
      {
        label: "Announcements",
        href: "/announcements",
        icon: IconMegaphone,
        requiredPermission: "announcement:read",
        keywords: "notice circular",
      },
      { label: "Notifications", href: "/notifications", icon: IconBell, keywords: "alerts" },
    ],
  },
  {
    label: "Finance",
    items: [
      {
        label: "Fee Structures",
        href: "/finance/fee-structures",
        icon: IconWallet,
        requiredPermission: "fee:read",
        keywords: "fees",
      },
      {
        label: "Invoices & Payments",
        href: "/finance/invoices",
        icon: IconReceipt,
        requiredPermission: "fee:read",
        keywords: "billing collect receipt",
      },
    ],
  },
  {
    label: "Insights",
    items: [
      {
        label: "Reports",
        href: "/reports",
        icon: IconChart,
        requiredPermission: "report:read",
        keywords: "analytics",
      },
    ],
  },
  {
    label: "Account",
    items: [
      { label: "My Account", href: "/account", icon: IconUser, keywords: "profile" },
      {
        label: "Change Password",
        href: "/account/change-password",
        icon: IconKey,
        keywords: "security",
      },
      {
        label: "Preferences",
        href: "/account/preferences",
        icon: IconSliders,
        keywords: "theme language settings",
      },
      {
        label: "Active Sessions",
        href: "/account/sessions",
        icon: IconMonitor,
        keywords: "devices",
      },
    ],
  },
];

export const NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((group) => group.items);

/**
 * The nav entry a pathname belongs to: the longest href that is the path
 * itself or a parent of it - so /students/123/edit highlights "Students",
 * while /account/preferences highlights "Preferences" (not "My Account").
 */
export function findActiveHref(pathname: string): string | null {
  let best: string | null = null;
  for (const item of NAV_ITEMS) {
    if (pathname === item.href || pathname.startsWith(`${item.href}/`)) {
      if (!best || item.href.length > best.length) best = item.href;
    }
  }
  return best;
}
