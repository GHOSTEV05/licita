"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/", label: "Procesos" },
  { href: "/perfil", label: "Perfil de la empresa" },
  { href: "/diseno", label: "Sistema de diseño" },
] as const;

/** Navegación principal; marca la página actual con aria-current (WCAG 1.3.1). */
export function MainNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Principal">
      <ul className="flex gap-1">
        {ITEMS.map((item) => {
          const current = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={current ? "page" : undefined}
                className="inline-flex min-h-11 items-center rounded px-3 text-tinta no-underline hover:bg-papel aria-[current=page]:font-semibold aria-[current=page]:text-sello aria-[current=page]:underline aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-8"
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
