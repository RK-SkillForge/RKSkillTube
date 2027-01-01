"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ROUTES } from "@/lib/constants";

export default function AdminIndexPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace(ROUTES.ADMIN_DASHBOARD);
  }, [router]);

  return null;
}
