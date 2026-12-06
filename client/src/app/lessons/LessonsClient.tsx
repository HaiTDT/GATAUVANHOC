"use client";

import { useEffect, useState, useTransition } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { LessonCard } from "@/components/LessonCard";
import { type Lesson, type Category } from "@/lib/api";

type Filters = {
  search: string;
  page: number;
  grade: string;
  categoryId: string;
};

const GRADE_GROUPS = [
  { name: "THCS", grades: [6, 7, 8, 9] },
  { name: "THPT", grades: [10, 11, 12] }
];

export function LessonsClient({
  lessons,
  categories,
  meta
}: {
  lessons: Lesson[];
  categories: Category[];
  meta: { page: number; totalPages: number; total: number };
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const filters: Filters = {
    search: searchParams.get("search") ?? "",
    grade: searchParams.get("grade") ?? "",
    categoryId: searchParams.get("categoryId") ?? "",
    page: Number(searchParams.get("page")) || 1
  };

  const [searchInput, setSearchInput] = useState(filters.search);

  useEffect(() => {
    setSearchInput(filters.search);
  }, [filters.search]);

  useEffect(() => {
    if (searchInput === filters.search) return;
    const timer = window.setTimeout(() => {
      updateFilters({ search: searchInput, page: 1 });
    }, 300);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  const updateFilters = (next: Partial<Filters>) => {
    const newFilters = { ...filters, ...next, page: next.page ?? 1 };
    const params = new URLSearchParams();
    if (newFilters.search) params.set("search", newFilters.search);
    if (newFilters.grade) params.set("grade", newFilters.grade);
    if (newFilters.categoryId) params.set("categoryId", newFilters.categoryId);
    if (newFilters.page > 1) params.set("page", String(newFilters.page));

    const qs = params.toString();
    startTransition(() => {
      router.push(qs ? `/lessons?${qs}` : "/lessons", { scroll: false });
    });
  };

  const handleGradeToggle = (gradeValue: string) => {
    updateFilters({ grade: filters.grade === gradeValue ? "" : gradeValue });
  };

  const handleCategoryToggle = (id: string) => {
    updateFilters({ categoryId: filters.categoryId === id ? "" : id });
  };

  const hasActiveFilter = Boolean(filters.search || filters.grade || filters.categoryId);

  return (
    <div>
      {/* Editorial Banner */}
      <section className="paper-pattern border-b border-outline-variant/80">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 md:py-16">
          <div className="max-w-3xl space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary-fixed text-secondary text-[11px] font-extrabold uppercase tracking-[0.16em]">
              Thư viện bài giảng
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-on-surface">
              Kho Tàng <span className="italic text-primary">Bài Học Ngữ Văn</span>
            </h1>
            <p className="text-sm sm:text-base leading-relaxed text-on-surface-variant">
              Hệ thống bài giảng phân loại theo khối lớp và chuyên đề: Đọc hiểu, Nghị luận văn học
              và Nghị luận xã hội — trình bày khoa học, dễ ôn tập.
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto flex max-w-7xl flex-col lg:flex-row gap-8 px-4 sm:px-6 lg:px-8 py-10 pb-24">
        {/* Left Sidebar Filter */}
        <aside className="w-full lg:w-64 flex-shrink-0">
          <div className="lg:sticky lg:top-24 rounded-2xl bg-white p-5 shadow-editorial border border-outline-variant/80 space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-outline-variant/60">
              <h3 className="text-sm font-extrabold text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-lg">tune</span>
                Bộ lọc học tập
              </h3>
              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={() => updateFilters({ grade: "", search: "", categoryId: "", page: 1 })}
                  className="text-xs font-bold text-primary hover:underline"
                >
                  Đặt lại
                </button>
              )}
            </div>

            {/* Categories */}
            <div>
              <h4 className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-outline mb-2.5 px-2">
                Chuyên đề
              </h4>
              <div className="space-y-1">
                {categories.map((category) => {
                  const selected = filters.categoryId === category.id;
                  return (
                    <button
                      type="button"
                      key={category.id}
                      onClick={() => handleCategoryToggle(category.id)}
                      className={`w-full text-left px-3 py-2 rounded-xl text-sm font-semibold transition-all flex items-center justify-between ${
                        selected
                          ? "bg-primary-fixed text-primary-dark font-bold"
                          : "text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
                      }`}
                    >
                      <span className="line-clamp-1">{category.name}</span>
                      {selected && <span className="material-symbols-outlined text-sm">check</span>}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Grade Levels */}
            {GRADE_GROUPS.map((group) => (
              <div key={group.name}>
                <h4 className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-outline mb-2.5 px-2">
                  Khối {group.name}
                </h4>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleGradeToggle(group.grades.join(","))}
                    className={`col-span-2 text-left px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-between ${
                      filters.grade === group.grades.join(",")
                        ? "bg-secondary text-white shadow-sm"
                        : "bg-surface-container-low text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    <span>Tất cả {group.name}</span>
                    {filters.grade === group.grades.join(",") && (
                      <span className="material-symbols-outlined text-sm">check</span>
                    )}
                  </button>
                  {group.grades.map((grade) => {
                    const selected = filters.grade === String(grade);
                    return (
                      <button
                        type="button"
                        key={grade}
                        onClick={() => handleGradeToggle(String(grade))}
                        className={`px-3 py-2 rounded-xl text-xs font-bold transition-all text-center border ${
                          selected
                            ? "bg-primary text-white border-primary shadow-sm"
                            : "bg-white border-outline-variant text-on-surface-variant hover:border-primary/40 hover:text-on-surface"
                        }`}
                      >
                        Lớp {grade}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </aside>

        {/* Main Content */}
        <section className="flex-1 min-w-0">
          <div className="mb-6 flex flex-col sm:flex-row gap-4 items-stretch sm:items-center justify-between rounded-2xl bg-white p-4 shadow-sm border border-outline-variant/80">
            <div className="relative flex-1 max-w-md">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 material-symbols-outlined text-outline text-lg">
                search
              </span>
              <input
                className="w-full rounded-xl border border-outline-variant bg-surface-container-low/70 pl-10 pr-4 py-2.5 text-sm text-on-surface placeholder:text-outline focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/15 focus:border-primary transition-all"
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Tìm tác phẩm, chuyên đề..."
                value={searchInput}
              />
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-4 text-xs font-semibold text-on-surface-variant px-1">
              {isPending && (
                <span className="text-primary font-bold animate-pulse">Đang cập nhật...</span>
              )}
              <span>
                <b className="text-on-surface">{meta.total}</b> bài học · Trang{" "}
                <b className="text-on-surface">{meta.page}</b>/{meta.totalPages || 1}
              </span>
            </div>
          </div>

          {lessons.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-outline-variant bg-white p-14 text-center text-on-surface-variant">
              <span className="material-symbols-outlined text-5xl text-outline mb-3 block">
                menu_book
              </span>
              <p className="text-sm font-medium">
                Không tìm thấy bài học nào phù hợp với bộ lọc hiện tại.
              </p>
              <button
                type="button"
                onClick={() => updateFilters({ grade: "", search: "", categoryId: "", page: 1 })}
                className="mt-4 px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-dark transition-colors"
              >
                Xóa bộ lọc và xem tất cả
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {lessons.map((lesson) => (
                <LessonCard key={lesson.id} lesson={lesson} />
              ))}
            </div>
          )}

          {meta.totalPages > 1 && (
            <div className="mt-12 flex items-center justify-center gap-2">
              <button
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-outline-variant bg-white text-primary hover:bg-primary-fixed disabled:opacity-40 transition-colors"
                disabled={meta.page <= 1}
                onClick={() => updateFilters({ page: meta.page - 1 })}
                type="button"
              >
                <span className="material-symbols-outlined">chevron_left</span>
              </button>
              <span className="flex h-10 min-w-[40px] px-3 items-center justify-center rounded-xl bg-primary font-bold text-white text-sm shadow-sm">
                {meta.page}
              </span>
              {meta.page + 1 <= meta.totalPages && (
                <button
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-outline-variant bg-white text-on-surface-variant hover:bg-surface-container-low text-sm font-semibold"
                  onClick={() => updateFilters({ page: meta.page + 1 })}
                  type="button"
                >
                  {meta.page + 1}
                </button>
              )}
              {meta.page + 2 <= meta.totalPages && (
                <button
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-outline-variant bg-white text-on-surface-variant hover:bg-surface-container-low text-sm font-semibold"
                  onClick={() => updateFilters({ page: meta.page + 2 })}
                  type="button"
                >
                  {meta.page + 2}
                </button>
              )}
              <button
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-outline-variant bg-white text-primary hover:bg-primary-fixed disabled:opacity-40 transition-colors"
                disabled={meta.page >= meta.totalPages}
                onClick={() => updateFilters({ page: meta.page + 1 })}
                type="button"
              >
                <span className="material-symbols-outlined">chevron_right</span>
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
