"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const BOTTOM_ITEMS = [
  { icon: "home", label: "Trang chủ", href: "/", exact: true },
  { icon: "menu_book", label: "Bài học", href: "/lessons" },
  { icon: "quiz", label: "Kho đề", href: "/exams" },
  { icon: "school", label: "Khóa học", href: "/courses" },
  { icon: "trending_up", label: "Tiến độ", href: "/learning-progress" }
];

export function MobileBottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Điều hướng di động"
      className="md:hidden fixed bottom-0 left-0 w-full glass-nav border-t border-outline-variant z-[90] pb-safe"
    >
      <div className="flex items-center justify-around h-16 px-1">
        {BOTTOM_ITEMS.map((item) => {
          const active = item.exact
            ? pathname === item.href
            : Boolean(pathname?.startsWith(item.href));

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-0.5 px-2.5 py-1.5 rounded-xl transition-colors ${
                active ? "text-primary font-bold" : "text-on-surface-variant"
              }`}
            >
              <span
                className={`material-symbols-outlined text-[22px] ${
                  active ? "scale-110" : ""
                }`}
                style={active ? { fontVariationSettings: "'FILL' 1, 'wght' 500" } : undefined}
              >
                {item.icon}
              </span>
              <span className="text-[10px] whitespace-nowrap">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
