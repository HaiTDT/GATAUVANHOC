import type { Metadata } from "next";
import { Be_Vietnam_Pro, Lora } from "next/font/google";
import { AppShell } from "../components/AppShell";
import { Providers } from "../components/Providers";
import "./globals.css";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["vietnamese", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
  display: "swap",
});

const lora = Lora({
  subsets: ["vietnamese", "latin"],
  weight: ["400", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Ga Tàu Văn Học – Nền tảng Học tập & Luyện đề Ngữ Văn",
  description:
    "Nền tảng học tập và luyện đề Ngữ Văn trực tuyến dành cho học sinh THCS & THPT — đọc hiểu chuyên sâu, tự luận theo khung và đồng hành cùng giáo viên."
};

const MATERIAL_ICONS = [
  "account_balance",
  "account_circle",
  "add",
  "add_box",
  "add_circle",
  "add_photo_alternate",
  "admin_panel_settings",
  "arrow_back",
  "arrow_downward",
  "arrow_forward",
  "arrow_upward",
  "article",
  "assignment",
  "assignment_late",
  "auto_awesome",
  "auto_fix_high",
  "auto_stories",
  "bedtime",
  "bookmark",
  "bookmark_add",
  "calendar_today",
  "call",
  "category",
  "chat",
  "check",
  "check_circle",
  "chevron_left",
  "chevron_right",
  "close",
  "content_copy",
  "dashboard",
  "delete",
  "download",
  "edit",
  "edit_document",
  "edit_note",
  "edit_square",
  "emoji_events",
  "error",
  "expand_more",
  "fact_check",
  "favorite",
  "forum",
  "grading",
  "group",
  "history",
  "history_edu",
  "home",
  "hourglass_top",
  "image",
  "inbox",
  "key",
  "library_books",
  "link",
  "lock",
  "lock_reset",
  "logout",
  "menu",
  "menu_book",
  "open_in_new",
  "pending",
  "pending_actions",
  "person",
  "person_add",
  "person_off",
  "play_circle",
  "print",
  "public",
  "quiz",
  "remove_circle",
  "schedule",
  "school",
  "search",
  "send",
  "share",
  "shield",
  "stars",
  "storefront",
  "sync",
  "task_alt",
  "timer",
  "toc",
  "trending_up",
  "tune",
  "upload_file",
  "verified",
  "verified_user",
  "visibility",
  "warning",
  "workspace_premium"
]
  .sort()
  .join(",");

const MATERIAL_SYMBOLS_HREF = `https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL@24,400,0..1&icon_names=${MATERIAL_ICONS}&display=swap`;

const apiOrigin = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000").origin;
  } catch {
    return null;
  }
})();

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={`${beVietnamPro.variable} ${lora.variable}`}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://images.unsplash.com" />
        {apiOrigin && <link rel="preconnect" href={apiOrigin} crossOrigin="anonymous" />}
        <link href={MATERIAL_SYMBOLS_HREF} rel="stylesheet" />
      </head>
      <body>
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}
