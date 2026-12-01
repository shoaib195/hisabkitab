"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Lock } from "lucide-react";
import { navPermission, type BookPermissionKey } from "@/lib/book-access";
import type { NavKey } from "@/components/layout/nav-config";
import { useBookAccess } from "@/components/books/use-book-access";
import { cn } from "@/lib/utils";

export function useNavLock(key: NavKey) {
  const { can, deny } = useBookAccess();
  const permission = navPermission(key);
  const locked = !can(permission);
  return {
    locked,
    permission,
    onLocked: () => {
      if (permission) deny(permission);
    },
  };
}

export function NavLockIcon({ className }: { className?: string }) {
  return <Lock className={cn("size-3.5 shrink-0 opacity-80", className)} aria-hidden />;
}

export function GuardedNavLink({
  href,
  navKey,
  className,
  lockClassName,
  showLock = true,
  children,
  ...rest
}: {
  href: string;
  navKey: NavKey;
  className?: string;
  lockClassName?: string;
  showLock?: boolean;
  children: ReactNode;
} & Omit<React.ComponentProps<typeof Link>, "href" | "className" | "children">) {
  const { locked, onLocked } = useNavLock(navKey);
  if (locked) {
    return (
      <button type="button" onClick={onLocked} className={className} aria-disabled>
        {children}
        {showLock ? <NavLockIcon className={lockClassName} /> : null}
      </button>
    );
  }
  return (
    <Link href={href} className={className} {...rest}>
      {children}
    </Link>
  );
}

export type { BookPermissionKey };
