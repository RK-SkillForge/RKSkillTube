"use client";

import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { useAuth } from "@/hooks/useAuth";

export default function AdminLayout({ children }: { children: ReactNode }) {
  const { isAdmin, initialized } = useAuth();

  // Wait until auth state is hydrated so admin UI never flashes to non-admins.
  if (!initialized) {
    return null;
  }

  // Hide all /admin routes from non-admins by rendering 404 Not Found.
  if (!isAdmin) {
    notFound();
  }

  return <>{children}</>;
}
