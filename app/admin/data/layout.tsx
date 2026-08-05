"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ADMIN_TABLES, TABLE_SPECS } from "@/lib/admin/spec";

/**
 * The tables behind the site: rooms, map geometry, sources, data issues and
 * the settings rows. Sessions themselves are edited on the site under /admin.
 */
export default function DataLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-4 lg:px-6">
      <nav className="mb-4 flex flex-wrap items-center gap-1">
        {ADMIN_TABLES.map((table) => {
          const href = `/admin/data/${table}`;
          const active = pathname === href;
          return (
            <Link
              key={table}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                active
                  ? "bg-cop-cyan text-cop-deep"
                  : "text-cop-muted hover:bg-cop-panel/60 hover:text-cop-ink"
              }`}
            >
              {TABLE_SPECS[table].label}
            </Link>
          );
        })}
      </nav>
      {children}
    </div>
  );
}
