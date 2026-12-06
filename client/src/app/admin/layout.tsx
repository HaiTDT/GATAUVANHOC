"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Protected } from "@/components/Protected";
import { useAuth } from "@/components/AuthProvider";

const ADMIN_GROUPS = [
  {
    title: "Tổng quan & Luyện đề",
    items: [
      { href: "/admin", label: "Tổng quan", icon: "dashboard", exact: true },
      { href: "/admin/exams", label: "Quản lý Kho đề", icon: "quiz" },
      { href: "/admin/submissions", label: "Chấm điểm Bài tập", icon: "grading" }
    ]
  },
  {
    title: "Chương trình học",
    items: [
      { href: "/admin/lessons", label: "Quản lý Bài học", icon: "menu_book" },
      { href: "/admin/categories", label: "Quản lý Danh mục", icon: "category" },
      { href: "/admin/courses", label: "Quản lý Khóa học", icon: "school" },
      { href: "/admin/enrollments", label: "Phê duyệt Học viên", icon: "verified_user" }
    ]
  },
  {
    title: "Nội dung & Trang chủ",
    items: [
      { href: "/admin/blogs", label: "Quản lý Blog", icon: "article" },
      { href: "/admin/banners", label: "Quản lý Banner", icon: "image" }
    ]
  }
];

function AdminShellContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isActive = (href: string, exact?: boolean) => {
    if (exact) return pathname === href;
    return Boolean(pathname?.startsWith(href));
  };

  const teacherInitials = (user?.fullName || "GV").slice(0, 2).toUpperCase();

  const renderSidebarNav = () => (
    <>
      <div className="px-6 pb-6 border-b border-white/10 flex items-center justify-between">
        <Link href="/admin" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center shadow-sm">
            <span className="material-symbols-outlined text-white text-2xl">auto_stories</span>
          </div>
          <div>
            <h1 className="font-serif text-lg font-bold text-[#FBF8F3] leading-none">
              Ga Tàu Văn Học
            </h1>
            <p className="text-amber-200/75 text-[10px] font-bold uppercase tracking-[0.18em] mt-1">
              Trạm điều hành
            </p>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-white/70 hover:bg-white/10"
        >
          <span className="material-symbols-outlined text-lg">close</span>
        </button>
      </div>

      <nav className="flex-1 px-3 py-5 space-y-6 overflow-y-auto no-scrollbar">
        {ADMIN_GROUPS.map((group) => (
          <div key={group.title}>
            <p className="px-3 mb-2 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#9C8D7E]">
              {group.title}
            </p>
            <div className="space-y-1">
              {group.items.map((item) => {
                const active = isActive(item.href, item.exact);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-all ${
                      active
                        ? "bg-primary text-white font-bold shadow-sm"
                        : "text-[#D8CBBF] hover:text-white hover:bg-white/10 font-medium"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}

        <div className="pt-4 border-t border-white/10">
          <Link
            href="/"
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#D8CBBF] hover:text-white hover:bg-white/10 transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">storefront</span>
            <span>Xem trang học sinh</span>
          </Link>
        </div>
      </nav>

      <div className="p-4 border-t border-white/10 bg-black/15">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-primary-fixed text-primary-dark flex items-center justify-center font-extrabold text-xs shrink-0">
              {teacherInitials}
            </div>
            <div className="min-w-0">
              <p className="text-white text-xs font-bold truncate">
                {user?.fullName || "Giáo viên"}
              </p>
              <p className="text-[#A99B8C] text-[10px] truncate">{user?.email || "Quản trị viên"}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              logout();
              router.push("/login");
            }}
            title="Đăng xuất"
            className="p-2 rounded-lg text-[#C7B9AA] hover:text-white hover:bg-white/10 transition-colors"
          >
            <span className="material-symbols-outlined text-lg">logout</span>
          </button>
        </div>
      </div>
    </>
  );

  return (
    <div className="bg-background font-body text-on-surface antialiased flex min-h-screen">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex h-screen w-64 fixed left-0 top-0 bg-[#261C15] shadow-xl flex-col pt-6 z-50">
        {renderSidebarNav()}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-[100] flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#261C15] flex flex-col pt-6 h-full shadow-2xl z-10">
            {renderSidebarNav()}
          </aside>
        </div>
      )}

      <div className="lg:ml-64 flex-1 flex flex-col min-h-screen min-w-0">
        <header className="sticky top-0 w-full z-40 glass-nav border-b border-outline-variant/80 flex items-center justify-between px-4 sm:px-8 h-16">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl text-on-surface hover:bg-surface-container"
              aria-label="Mở thanh điều hướng quản trị"
            >
              <span className="material-symbols-outlined">menu</span>
            </button>
            <span className="text-xs font-extrabold uppercase tracking-[0.16em] text-secondary hidden sm:inline">
              Khu vực Giáo viên & Quản trị
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/admin/exams/import"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-outline-variant bg-white text-primary text-xs font-bold hover:bg-primary-fixed transition-colors"
            >
              <span className="material-symbols-outlined text-base">upload_file</span>
              Nhập PDF / Word
            </Link>
            <Link
              href="/admin/exams/new"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-dark shadow-sm transition-colors"
            >
              <span className="material-symbols-outlined text-base">add</span>
              Tạo đề mới
            </Link>
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-8">{children}</main>
      </div>
    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Protected adminOnly>
      <AdminShellContent>{children}</AdminShellContent>
    </Protected>
  );
}
