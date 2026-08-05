"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AdminGate, useAdminAuth } from "./admin-auth";

/** One slim strip above the site, so editing never hides the page itself. */
function AdminBar() {
  const { signOut } = useAdminAuth();
  const onData = usePathname().startsWith("/admin/data");

  return (
    <div className="sticky top-0 z-40 flex items-center gap-3 bg-cop-cyan px-4 py-1.5 text-xs font-semibold text-cop-deep lg:px-6">
      <span>{onData ? "Editing data tables" : "Editing — click any text"}</span>
      <Link
        href={onData ? "/admin" : "/admin/data/rooms"}
        className="ml-auto underline-offset-2 hover:underline"
      >
        {onData ? "Back to the site" : "Data tables"}
      </Link>
      <Link href="/" className="underline-offset-2 hover:underline">
        View public site
      </Link>
      <button
        type="button"
        onClick={signOut}
        className="underline-offset-2 hover:underline"
      >
        Sign out
      </button>
    </div>
  );
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AdminGate>
      <div className="flex min-h-full flex-col">
        <AdminBar />
        {children}
      </div>
    </AdminGate>
  );
}
