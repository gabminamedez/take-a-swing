"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/play", label: "Play" },
  { href: "/leaderboard", label: "Leaderboard" },
];

export function NavLinks({ className, tabBar }: { className?: string; tabBar?: boolean }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Primary" className={cn("items-stretch gap-6", className ?? "flex", tabBar && "flex")}>
      {ITEMS.map(({ href, label }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "tas-arcade flex items-center border-b-4 border-transparent px-1 text-sm tracking-[0.02em]",
              active ? "border-close text-chalk" : "text-chalk-muted hover:text-chalk",
              tabBar && "flex-1 justify-center",
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
