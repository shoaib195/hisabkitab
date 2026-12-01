"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { BookPermissionKey } from "@/lib/book-access";
import { useBookAccess } from "@/components/books/use-book-access";

export function RequireBookAccess({
  permission,
  children,
}: {
  permission: BookPermissionKey;
  children: ReactNode;
}) {
  const router = useRouter();
  const { can, deny, ready } = useBookAccess();
  const allowed = can(permission);
  const warned = useRef(false);

  useEffect(() => {
    if (!ready || allowed || warned.current) return;
    warned.current = true;
    deny(permission);
    router.replace("/dashboard");
  }, [allowed, deny, permission, ready, router]);

  if (!ready || !allowed) return null;
  return children;
}
