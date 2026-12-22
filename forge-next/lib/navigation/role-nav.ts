import type { UserRole } from "@forge/core/auth/types";

export type SidebarNavIcon =
  | "home"
  | "plans"
  | "athletes"
  | "maxes"
  | "history"
  | "settings";

export type RoleNavItem = {
  href: string;
  label: string;
  icon: SidebarNavIcon;
  exact?: boolean;
};

export const roleNavItems: Record<UserRole, RoleNavItem[]> = {
  coach: [
    { href: "/coach", label: "Home", icon: "home", exact: true },
    { href: "/coach/plans", label: "Plans", icon: "plans" },
    { href: "/coach/exercises", label: "Exercises", icon: "maxes" },
    { href: "/coach/athletes", label: "Athletes", icon: "athletes" },
  ],
  athlete: [
    { href: "/athlete", label: "Home", icon: "home", exact: true },
    { href: "/athlete/maxes", label: "Maxes", icon: "maxes" },
    { href: "/athlete/history", label: "History", icon: "history" },
    { href: "/athlete/settings", label: "Settings", icon: "settings" },
  ],
};

export function settingsPathForRole(role: UserRole): string {
  return `/${role}/settings`;
}
