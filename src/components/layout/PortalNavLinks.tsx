"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export interface PortalNavItem {
  href: string;
  label: string;
}

interface PortalNavLinksProps {
  items: PortalNavItem[];
  variant?: "light" | "dark";
}

export function PortalNavLinks({
  items,
  variant = "light",
}: PortalNavLinksProps) {
  const pathname = usePathname();

  return (
    <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
      {items.map((item) => {
        const isRoot =
          item.href === "/dashboard" ||
          item.href === "/provider" ||
          item.href === "/admin";
        const active = isRoot
          ? pathname === item.href
          : pathname.startsWith(item.href);

        const lightClasses = active
          ? "bg-zambezi-800 text-white font-semibold shadow-xs"
          : "text-stone-700 hover:bg-zambezi-50 hover:text-zambezi-900";

        const darkClasses = active
          ? "bg-sunset-600 text-white font-semibold shadow-xs"
          : "text-stone-200 hover:bg-zambezi-800 hover:text-white";

        return (
          <Link
            key={item.href}
            href={item.href}
            className={`px-3.5 py-2.5 rounded-xl text-sm whitespace-nowrap transition-colors ${
              variant === "dark" ? darkClasses : lightClasses
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
