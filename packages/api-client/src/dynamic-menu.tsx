"use client";

import Link from "next/link";
import { useHasPermission } from "./auth-provider";

/**
 * Dynamic Menu Rendering / Role-aware Navigation (Task 1.8).
 *
 * A generic, reusable menu-item filter - takes a list of items each with
 * an optional requiredPermission, renders only the ones the caller can
 * see. Deliberately contains NO real navigation items or business-module
 * links: Task 1.8 explicitly excludes Dashboard Features, and this
 * component is the reusable MECHANISM a future Dashboard task wires real
 * items into, not a Dashboard itself.
 *
 * "Hidden menu items cannot be opened directly" (Task 1.8's security
 * requirement): this component only controls whether a link is
 * *rendered* - it grants no access by itself. The link's destination
 * page (if built as a RequirePermissionPage, permission-guard.tsx) and
 * every API call that page makes are independently protected server-side,
 * so a hidden item's URL being guessed or bookmarked still resolves to a
 * denied page/request, never to real data.
 */

export interface MenuItem {
  label: string;
  href: string;
  requiredPermission?: string;
}

function MenuItemLink({ item }: { item: MenuItem }) {
  return (
    <Link
      href={item.href}
      className="block rounded-md px-3 py-2 text-sm text-neutral-700 hover:bg-neutral-100"
    >
      {item.label}
    </Link>
  );
}

function GatedMenuItem({ item }: { item: MenuItem & { requiredPermission: string } }) {
  const allowed = useHasPermission(item.requiredPermission);
  if (!allowed) return null;
  return <MenuItemLink item={item} />;
}

export function DynamicMenu({ items }: { items: MenuItem[] }) {
  return (
    <nav aria-label="Main navigation" className="space-y-1">
      {items.map((item) =>
        item.requiredPermission ? (
          <GatedMenuItem key={item.href} item={item as MenuItem & { requiredPermission: string }} />
        ) : (
          <MenuItemLink key={item.href} item={item} />
        ),
      )}
    </nav>
  );
}
