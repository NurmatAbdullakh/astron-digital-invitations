import type { Metadata } from "next";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { getAdminCredentials } from "@/server/admin/auth";
import "./admin.css";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

/** Access is enforced in src/proxy.ts; this is a second guard if the proxy matcher ever changes. */
export default function AdminLayout({ children }: { children: ReactNode }) {
  if (!getAdminCredentials()) notFound();
  return <div className="admin">{children}</div>;
}
