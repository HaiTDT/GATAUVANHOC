"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "../AuthProvider";

const NAV_ITEMS = [
  { href: "/", label: "Trang chủ", icon: "home", exact: true },
  { href: "/lessons", label: "Bài học", icon: "menu_book" },
  { href: "/courses", label: "Khóa học", icon: "school" },
  { href: "/exams", label: "Kho đề", icon: "quiz" },
  { href: "/blogs", label: "Blog", icon: "article" }
];

const QUICK_SEARCH_TAGS = ["Truyện Kiều", "Tây Tiến", "Đọc hiểu", "Nghị luận"];

export function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, logout } = useAuth();

  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchPanelRef = useRef<HTMLDivElement>(null);
  const accountMenuRef = useRef<HTMLDivElement>(null);

  const isActive = (href: string, exact?: boolean) => {
    if (exact) return pathname === href;
    return Boolean(pathname?.startsWith(href));
  };

  // Subtle shadow when scrolled
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Auto-focus search input when popover opens
  useEffect(() => {
    if (searchOpen) {
      window.setTimeout(() => searchInputRef.current?.focus(), 40);
    }
  }, [searchOpen]);

  // Close popovers on Escape or outside click + Ctrl/Cmd+K quick search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSearchOpen(false);
        setAccountOpen(false);
        setIsMenuOpen(false);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        const target = e.target as HTMLElement | null;
        const isEditable =
          target &&
          (target.tagName === "INPUT" ||
            target.tagName === "TEXTAREA" ||
            target.isContentEditable);
        if (!isEditable) {
          e.preventDefault();
          setAccountOpen(false);
          setIsMenuOpen(false);
          setSearchOpen((v) => !v);
        }
      }
    };
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (searchOpen && searchPanelRef.current && !searchPanelRef.current.contains(target)) {
        setSearchOpen(false);
      }
      if (accountOpen && accountMenuRef.current && !accountMenuRef.current.contains(target)) {
        setAccountOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onMouseDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onMouseDown);
    };
  }, [searchOpen, accountOpen]);

  // Prevent background page scroll while mobile drawer is open
  useEffect(() => {
    if (!isMenuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isMenuOpen]);

  // Close popovers on navigation
  useEffect(() => {
    setSearchOpen(false);
    setAccountOpen(false);
    setIsMenuOpen(false);
  }, [pathname]);

  const executeSearch = (keyword: string) => {
    const clean = keyword.trim();
    if (!clean) return;
    router.push(`/lessons?search=${encodeURIComponent(clean)}`);
    setSearchQuery("");
    setSearchOpen(false);
    setIsMenuOpen(false);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeSearch(searchQuery);
  };

  const displayName = user?.fullName?.trim() || user?.email?.split("@")[0] || "Học sinh";
  const initials = displayName
    .split(/\s+/)
    .slice(-2)
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
          scrolled
            ? "bg-[#FBF8F3]/95 backdrop-blur-lg border-b border-outline-variant shadow-[0_6px_24px_-12px_rgba(38,28,21,0.14)]"
            : "bg-[#FBF8F3]/85 backdrop-blur-md border-b border-outline-variant/60"
        }`}
      >
        {/* Subtle 2px warm editorial accent line at very top (2px + 70px = 72px exact) */}
        <div className="h-[2px] w-full bg-gradient-to-r from-primary via-accent to-secondary opacity-90" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="h-[70px] flex items-center justify-between gap-3 lg:gap-4">
          {/* LEFT: Brand Lockup */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              aria-label="Mở menu điều hướng"
              className="w-10 h-10 lg:hidden flex items-center justify-center text-on-surface hover:bg-surface-container rounded-xl transition-colors"
            >
              <span className="material-symbols-outlined text-[22px]">
                {isMenuOpen ? "close" : "menu"}
              </span>
            </button>

            <Link href="/" className="flex items-center gap-3 group whitespace-nowrap">
              <div className="relative w-10 h-10 rounded-xl bg-white ring-1 ring-outline-variant/80 shadow-sm flex items-center justify-center p-1 group-hover:ring-primary/50 transition-all">
                <Image
                  src="/logo.png"
                  alt="Ga Tàu Văn Học"
                  width={34}
                  height={34}
                  className="object-contain"
                  priority
                />
              </div>
              <div className="leading-none">
                <span className="block font-serif text-[19px] sm:text-[21px] font-bold tracking-tight text-on-surface group-hover:text-primary transition-colors">
                  Ga Tàu Văn Học
                </span>
                <span className="hidden sm:block text-[10px] font-bold uppercase tracking-[0.2em] text-secondary mt-1">
                  Học Văn chủ động
                </span>
              </div>
            </Link>
          </div>

          {/* CENTER: Floating Segmented Pill Navigation */}
          <nav
            aria-label="Điều hướng chính"
            className="hidden lg:flex items-center bg-surface-container-low/95 border border-outline-variant/80 rounded-full p-1 shadow-[inset_0_1px_2px_rgba(38,28,21,0.03)]"
          >
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.href, item.exact);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative px-3 xl:px-4 py-1.5 rounded-full text-[13.5px] whitespace-nowrap transition-all duration-200 ${
                    active
                      ? "bg-white text-primary-dark font-bold shadow-[0_2px_8px_-2px_rgba(124,77,43,0.18)] ring-1 ring-outline-variant/60"
                      : "text-on-surface-variant font-semibold hover:text-on-surface hover:bg-white/60"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* RIGHT: Clean Action Cluster (Expandable Search + Account/Auth) */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Search Trigger + Popover */}
            <div ref={searchPanelRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setSearchOpen((v) => !v);
                  setAccountOpen(false);
                }}
                aria-label="Tìm kiếm bài học"
                aria-expanded={searchOpen}
                title="Tìm kiếm bài học (Ctrl + K)"
                className={`h-10 px-2.5 xl:px-3.5 rounded-full border flex items-center gap-2 text-xs font-semibold transition-all ${
                  searchOpen
                    ? "bg-white border-primary text-primary shadow-sm ring-2 ring-primary/10"
                    : "bg-white/80 border-outline-variant text-on-surface-variant hover:border-primary/40 hover:text-on-surface"
                }`}
              >
                <span className="material-symbols-outlined text-[19px]">search</span>
                <span className="hidden xl:inline text-outline font-medium">Tìm bài học...</span>
              </button>

              {searchOpen && (
                <div className="absolute right-0 mt-2.5 w-[min(92vw,360px)] bg-white rounded-2xl border border-outline-variant shadow-editorial-hover p-4 z-50">
                  <form onSubmit={handleSearchSubmit} className="flex gap-2">
                    <div className="relative flex-1">
                      <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-[18px]">
                        search
                      </span>
                      <input
                        ref={searchInputRef}
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Nhập tên tác phẩm, bài học..."
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant text-sm text-on-surface placeholder:text-outline focus:bg-white focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-4 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-dark transition-colors shrink-0"
                    >
                      Tìm
                    </button>
                  </form>
                  <div className="mt-3 pt-3 border-t border-outline-variant/60">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-outline mb-2">
                      Gợi ý tìm nhanh
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {QUICK_SEARCH_TAGS.map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => executeSearch(tag)}
                          className="px-2.5 py-1 rounded-lg bg-surface-container-low hover:bg-primary-fixed text-xs font-semibold text-on-surface-variant hover:text-primary-dark transition-colors"
                        >
                          {tag}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Admin Quick Pill (1-click teacher studio access) */}
            {user?.role === "ADMIN" && (
              <Link
                href="/admin"
                className="hidden sm:inline-flex items-center gap-1.5 h-10 px-3.5 rounded-full text-xs font-bold text-white bg-secondary hover:bg-secondary-dark transition-colors shadow-sm whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[16px]">admin_panel_settings</span>
                <span>Giáo viên</span>
              </Link>
            )}

            {/* Authenticated Account Dropdown OR Guest Auth CTAs */}
            {user ? (
              <div ref={accountMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setAccountOpen((v) => !v);
                    setSearchOpen(false);
                  }}
                  aria-expanded={accountOpen}
                  aria-haspopup="menu"
                  className={`h-10 pl-1.5 pr-2.5 rounded-full border flex items-center gap-2 transition-all ${
                    accountOpen
                      ? "bg-white border-primary shadow-sm ring-2 ring-primary/10"
                      : "bg-white/90 border-outline-variant hover:border-primary/40"
                  }`}
                >
                  <div className="w-7 h-7 rounded-full bg-primary text-white flex items-center justify-center text-[11px] font-extrabold shrink-0">
                    {initials}
                  </div>
                  <span className="hidden xl:inline max-w-[108px] truncate text-xs font-bold text-on-surface">
                    {displayName}
                  </span>
                  <span
                    className={`material-symbols-outlined text-[16px] text-on-surface-variant transition-transform duration-200 ${
                      accountOpen ? "rotate-180" : ""
                    }`}
                  >
                    expand_more
                  </span>
                </button>

                {accountOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2.5 w-64 bg-white rounded-2xl border border-outline-variant shadow-editorial-hover overflow-hidden z-50"
                  >
                    <div className="px-4 py-3.5 bg-surface-container-low/80 border-b border-outline-variant/70">
                      <p className="text-sm font-bold text-on-surface truncate">{displayName}</p>
                      <p className="text-xs text-on-surface-variant truncate">{user.email}</p>
                      <span
                        className={`inline-block mt-1.5 px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider ${
                          user.role === "ADMIN"
                            ? "bg-secondary-fixed text-secondary"
                            : "bg-primary-fixed text-primary-dark"
                        }`}
                      >
                        {user.role === "ADMIN" ? "Giáo viên / Quản trị" : "Học sinh"}
                      </span>
                    </div>

                    <div className="p-2 space-y-0.5">
                      <DropdownLink
                        href="/learning-progress"
                        icon="trending_up"
                        label="Tiến độ học tập"
                      />
                      <DropdownLink
                        href="/my-courses"
                        icon="auto_stories"
                        label="Khóa học của tôi"
                      />
                      <DropdownLink href="/assignments" icon="assignment" label="Bài tập của tôi" />

                      {user.role === "ADMIN" && (
                        <>
                          <div className="my-1.5 h-px bg-outline-variant/60" />
                          <DropdownLink
                            href="/admin"
                            icon="dashboard"
                            label="Bảng điều khiển Giáo viên"
                            accent
                          />
                          <DropdownLink
                            href="/admin/exams"
                            icon="quiz"
                            label="Quản lý Kho đề"
                            accent
                          />
                        </>
                      )}

                      <div className="my-1.5 h-px bg-outline-variant/60" />
                      <button
                        type="button"
                        onClick={() => {
                          setAccountOpen(false);
                          logout();
                          router.push("/login");
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-error hover:bg-error-container transition-colors"
                      >
                        <span className="material-symbols-outlined text-[18px]">logout</span>
                        <span>Đăng xuất</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <Link
                  href="/register"
                  className="hidden sm:inline-flex items-center h-10 px-4 rounded-full text-xs font-bold text-on-surface-variant hover:text-primary hover:bg-surface-container-low transition-colors whitespace-nowrap"
                >
                  Đăng ký
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 h-10 px-4 sm:px-5 rounded-full cta-gradient text-white text-xs sm:text-[13px] font-bold shadow-sm hover:opacity-95 transition-all whitespace-nowrap"
                >
                  <span>Đăng nhập</span>
                  <span className="material-symbols-outlined text-[16px] hidden sm:inline">
                    arrow_forward
                  </span>
                </Link>
              </div>
            )}
            </div>
          </div>
        </div>
      </header>

      {/* MOBILE DRAWER (rendered outside <header> so backdrop-blur doesn't trap position:fixed) */}
      <div
        className={`lg:hidden fixed inset-0 z-[100] transition-opacity duration-300 ${
          isMenuOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        aria-hidden={!isMenuOpen}
      >
        <div
          className="absolute inset-0 bg-on-surface/50 backdrop-blur-sm"
          onClick={() => setIsMenuOpen(false)}
        />

        <div
          className={`absolute left-0 top-0 h-full w-[84%] max-w-[320px] bg-background shadow-2xl transition-transform duration-300 transform ${
            isMenuOpen ? "translate-x-0" : "-translate-x-full"
          } overflow-y-auto flex flex-col`}
        >
          <div className="academy-gradient p-6 text-white flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/15 rounded-xl flex items-center justify-center border border-white/25">
                <span className="material-symbols-outlined text-2xl">auto_stories</span>
              </div>
              <div>
                <p className="font-serif font-bold text-lg leading-tight">Ga Tàu Văn Học</p>
                <p className="text-[11px] text-amber-100/80">Học Văn chủ động</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsMenuOpen(false)}
              aria-label="Đóng menu điều hướng"
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20"
            >
              <span className="material-symbols-outlined text-lg">close</span>
            </button>
          </div>

          <form onSubmit={handleSearchSubmit} className="p-4 border-b border-outline-variant/70">
            <div className="relative">
              <input
                className="w-full bg-white border border-outline-variant rounded-xl pl-3.5 pr-9 py-2.5 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
                placeholder="Tìm kiếm bài học..."
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <button
                type="submit"
                aria-label="Tìm kiếm"
                className="material-symbols-outlined absolute right-2.5 top-1/2 -translate-y-1/2 text-primary text-[20px]"
              >
                search
              </button>
            </div>
          </form>

          <div className="flex flex-col p-3 gap-1 flex-1">
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.href, item.exact);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setIsMenuOpen(false)}
                  className={`flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${
                    active
                      ? "bg-primary-fixed text-primary-dark font-bold"
                      : "text-on-surface-variant hover:bg-surface-container-low"
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
                  <span>{item.label}</span>
                </Link>
              );
            })}

            {user ? (
              <>
                <div className="my-2 h-px bg-outline-variant/60" />
                <Link
                  href="/my-courses"
                  onClick={() => setIsMenuOpen(false)}
                  className="flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-semibold text-on-surface-variant hover:bg-surface-container-low"
                >
                  <span className="material-symbols-outlined text-[20px]">auto_stories</span>
                  <span>Khóa học của tôi</span>
                </Link>
                <Link
                  href="/learning-progress"
                  onClick={() => setIsMenuOpen(false)}
                  className="flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-semibold text-on-surface-variant hover:bg-surface-container-low"
                >
                  <span className="material-symbols-outlined text-[20px]">trending_up</span>
                  <span>Tiến độ học tập</span>
                </Link>
                <Link
                  href="/assignments"
                  onClick={() => setIsMenuOpen(false)}
                  className="flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-semibold text-on-surface-variant hover:bg-surface-container-low"
                >
                  <span className="material-symbols-outlined text-[20px]">assignment</span>
                  <span>Bài tập của tôi</span>
                </Link>
                {user.role === "ADMIN" && (
                  <Link
                    href="/admin"
                    onClick={() => setIsMenuOpen(false)}
                    className="flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-bold text-secondary bg-secondary-fixed/70"
                  >
                    <span className="material-symbols-outlined text-[20px]">
                      admin_panel_settings
                    </span>
                    <span>Quản trị Giáo viên</span>
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setIsMenuOpen(false);
                    logout();
                    router.push("/login");
                  }}
                  className="mt-1 flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-bold text-error hover:bg-error-container transition-colors text-left"
                >
                  <span className="material-symbols-outlined text-[20px]">logout</span>
                  <span>Đăng xuất</span>
                </button>
              </>
            ) : (
              <>
                <div className="my-2 h-px bg-outline-variant/60" />
                <div className="grid grid-cols-2 gap-2 px-1 pt-1">
                  <Link
                    href="/login"
                    onClick={() => setIsMenuOpen(false)}
                    className="flex items-center justify-center py-2.5 rounded-xl cta-gradient text-white text-xs font-bold shadow-sm"
                  >
                    Đăng nhập
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setIsMenuOpen(false)}
                    className="flex items-center justify-center py-2.5 rounded-xl bg-white border border-outline-variant text-on-surface text-xs font-bold hover:border-primary/40"
                  >
                    Đăng ký
                  </Link>
                </div>
              </>
            )}
          </div>

          <div className="p-4 border-t border-outline-variant/70 text-xs text-on-surface-variant">
            Hỗ trợ học tập: <b className="text-on-surface">0325 831 185</b>
          </div>
        </div>
      </div>
    </>
  );
}

function DropdownLink({
  href,
  icon,
  label,
  accent = false
}: {
  href: string;
  icon: string;
  label: string;
  accent?: boolean;
}) {
  return (
    <Link
      href={href}
      role="menuitem"
      className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
        accent
          ? "text-secondary hover:bg-secondary-fixed/70 font-bold"
          : "text-on-surface hover:bg-surface-container-low"
      }`}
    >
      <span className="material-symbols-outlined text-[18px] opacity-80">{icon}</span>
      <span>{label}</span>
    </Link>
  );
}
