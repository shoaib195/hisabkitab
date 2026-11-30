import { BarChart3, LayoutDashboard, ReceiptText, Settings } from "lucide-react";

export type NavKey = "dashboard" | "analytics" | "history" | "settings";

export const NAV_GROUPS: {
  group: "overview" | "records" | "account";
  items: { key: NavKey; href: string; icon: typeof LayoutDashboard }[];
}[] = [
  {
    group: "overview",
    items: [
      { key: "dashboard", href: "/dashboard", icon: LayoutDashboard },
      { key: "analytics", href: "/analytics", icon: BarChart3 },
    ],
  },
  { group: "records", items: [{ key: "history", href: "/history", icon: ReceiptText }] },
  { group: "account", items: [{ key: "settings", href: "/settings", icon: Settings }] },
];

export function pageKeyFromPath(pathname: string): NavKey | null {
  if (pathname.startsWith("/dashboard")) return "dashboard";
  if (pathname.startsWith("/analytics")) return "analytics";
  if (pathname.startsWith("/history")) return "history";
  if (pathname.startsWith("/settings")) return "settings";
  return null;
}

export function initialsOf(name: string) {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .map((n) => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "HK"
  );
}
