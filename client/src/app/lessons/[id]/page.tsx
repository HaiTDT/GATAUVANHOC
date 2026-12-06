import Link from "next/link";
import { serverApi } from "@/lib/api-server";
import { cleanPlainExcerpt, processArticleHtml } from "@/lib/article-utils";
import {
  ArticleBodyReader,
  ReadingProgressBar,
  ShareArticleButton,
  TableOfContentsCard
} from "@/components/ArticleReaderTools";

export const revalidate = 180;

export default async function LessonDetailPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let lesson: any = null;
  let relatedLessons: any[] = [];
  let error = "";

  try {
    const [lessonRes, relatedRes] = await Promise.all([
      serverApi.getLesson(id),
      serverApi.getLessons({ limit: 6 }).catch(() => ({ data: [] }))
    ]);
    lesson = lessonRes;
    relatedLessons = (relatedRes.data || []).filter((l: any) => l.id !== id).slice(0, 4);
  } catch (err) {
    error = err instanceof Error ? err.message : "Không thể tải bài học";
  }

  if (!lesson) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-20 text-center space-y-5">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-primary-fixed text-primary flex items-center justify-center">
          <span className="material-symbols-outlined text-3xl">auto_stories</span>
        </div>
        <h1 className="font-serif text-2xl font-bold text-on-surface">
          {error || "Không tìm thấy bài học"}
        </h1>
        <Link
          href="/lessons"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full cta-gradient text-white text-sm font-bold shadow-sm"
        >
          <span className="material-symbols-outlined text-base">arrow_back</span>
          Quay lại kho bài học
        </Link>
      </div>
    );
  }

  const processed = processArticleHtml(lesson.content);
  const summary = cleanPlainExcerpt(lesson.description);
  const updatedDate = lesson.updatedAt || lesson.createdAt;
  const formattedDate = updatedDate
    ? new Date(updatedDate).toLocaleDateString("vi-VN", {
        day: "numeric",
        month: "long",
        year: "numeric"
      })
    : "";

  return (
    <div className="py-2 md:py-5 space-y-7">
      <ReadingProgressBar />

      {/* Breadcrumb */}
      <nav
        aria-label="Đường dẫn"
        className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-on-surface-variant print:hidden"
      >
        <Link href="/" className="hover:text-primary transition-colors">
          Trang chủ
        </Link>
        <span className="material-symbols-outlined text-sm text-outline">chevron_right</span>
        <Link href="/lessons" className="hover:text-primary transition-colors">
          Kho bài học
        </Link>
        <span className="material-symbols-outlined text-sm text-outline">chevron_right</span>
        <span className="text-primary font-bold line-clamp-1 max-w-[260px] sm:max-w-lg">
          {lesson.title}
        </span>
      </nav>

      {/* Editorial Study Header Banner */}
      <header className="relative rounded-3xl paper-pattern border border-outline-variant/85 shadow-editorial overflow-hidden">
        <div className="h-[3px] w-full bg-gradient-to-r from-primary via-accent to-secondary" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary-fixed/35 via-transparent to-secondary-fixed/25"
        />
        <div className="relative p-6 sm:p-9 md:p-11">
          <div className="max-w-4xl">
            <div className="flex flex-wrap items-center gap-2 mb-4">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-fixed text-primary-dark text-[11px] font-extrabold uppercase tracking-[0.12em]">
                <span className="material-symbols-outlined text-[14px]">menu_book</span>
                {lesson.category?.name || "Bài học Ngữ Văn"}
              </span>
              {lesson.grade && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-secondary-fixed text-secondary text-[11px] font-extrabold uppercase tracking-[0.12em]">
                  Lớp {lesson.grade}
                </span>
              )}
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/90 border border-outline-variant/80 text-on-surface-variant text-xs font-semibold">
                <span className="material-symbols-outlined text-[14px] text-primary">schedule</span>
                {processed.readingMinutes} phút đọc
              </span>
              {formattedDate && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/90 border border-outline-variant/80 text-on-surface-variant text-xs font-semibold">
                  <span className="material-symbols-outlined text-[14px] text-accent">
                    calendar_today
                  </span>
                  {formattedDate}
                </span>
              )}
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl md:text-[42px] font-bold text-on-surface leading-[1.2] tracking-[-0.015em]">
              {lesson.title}
            </h1>

            {summary && (
              <p className="mt-4 text-on-surface-variant text-sm sm:text-base leading-relaxed max-w-3xl">
                {summary}
              </p>
            )}
          </div>
        </div>
      </header>

      {/* Main 2-Column Study Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 xl:gap-10 items-start">
        {/* Main Study Sheet */}
        <div className="lg:col-span-8 space-y-7">
          {lesson.videoUrl && (
            <section className="rounded-3xl overflow-hidden bg-white border border-outline-variant/80 shadow-editorial print:hidden">
              <div className="px-5 py-3 bg-surface-container-low/80 border-b border-outline-variant/60 flex items-center gap-2 text-xs font-bold text-primary-dark uppercase tracking-wider">
                <span className="material-symbols-outlined text-base text-secondary">
                  play_circle
                </span>
                Video bài giảng minh họa
              </div>
              <div className="aspect-video relative bg-[#261C15]">
                <iframe
                  src={lesson.videoUrl.replace("watch?v=", "embed/")}
                  title={lesson.title}
                  loading="lazy"
                  className="absolute top-0 left-0 w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            </section>
          )}

          <article className="bg-white rounded-3xl border border-outline-variant/80 shadow-editorial overflow-hidden">
            <ArticleBodyReader html={processed.html} contentClassName="lesson-content" />

            <footer className="px-6 sm:px-10 md:px-14 pb-9 pt-6 border-t border-outline-variant/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/lessons"
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-on-surface-variant hover:text-primary transition-colors"
                >
                  <span className="material-symbols-outlined text-lg">arrow_back</span>
                  Quay lại kho bài học
                </Link>
                <ShareArticleButton />
              </div>

              <Link
                href="/exams"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-secondary text-white text-sm font-bold hover:bg-secondary-dark transition-colors shadow-sm"
              >
                <span className="material-symbols-outlined text-lg">quiz</span>
                Luyện đề đọc hiểu ngay
              </Link>
            </footer>
          </article>
        </div>

        {/* Sticky Study Sidebar */}
        <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24 print:hidden">
          <TableOfContentsCard items={processed.toc} title="Mục lục bài học" />

          {/* Study Quick Overview */}
          <div className="bg-white rounded-2xl p-6 border border-outline-variant/80 shadow-editorial space-y-4">
            <h3 className="font-serif text-lg font-bold text-on-surface pb-3 border-b border-outline-variant/60 flex items-center gap-2">
              <span className="material-symbols-outlined text-secondary text-[20px]">school</span>
              Thông tin bài học
            </h3>
            <dl className="space-y-2.5 text-xs sm:text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-on-surface-variant font-medium">Chuyên đề</dt>
                <dd className="font-bold text-on-surface text-right">
                  {lesson.category?.name || "Ngữ Văn tổng hợp"}
                </dd>
              </div>
              {lesson.grade && (
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-on-surface-variant font-medium">Khối lớp</dt>
                  <dd className="font-bold text-secondary">Lớp {lesson.grade}</dd>
                </div>
              )}
              <div className="flex items-center justify-between gap-3">
                <dt className="text-on-surface-variant font-medium">Thời lượng đọc</dt>
                <dd className="font-bold text-on-surface">~{processed.readingMinutes} phút</dd>
              </div>
              {processed.wordCount > 0 && (
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-on-surface-variant font-medium">Độ dài tài liệu</dt>
                  <dd className="font-bold text-on-surface">
                    {processed.wordCount.toLocaleString("vi-VN")} chữ
                  </dd>
                </div>
              )}
            </dl>
          </div>

          {/* Related Lessons */}
          {relatedLessons.length > 0 && (
            <div className="bg-white rounded-2xl p-6 border border-outline-variant/80 shadow-editorial">
              <div className="flex items-center justify-between pb-3 mb-3.5 border-b border-outline-variant/60">
                <h3 className="font-serif text-lg font-bold text-on-surface flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-[20px]">
                    auto_stories
                  </span>
                  Bài học khác
                </h3>
                <Link
                  href="/lessons"
                  className="text-[11px] font-bold text-primary hover:underline uppercase tracking-wider"
                >
                  Tất cả
                </Link>
              </div>

              <div className="space-y-2">
                {relatedLessons.map((item: any, idx: number) => (
                  <Link
                    key={item.id}
                    href={`/lessons/${item.id}`}
                    className="flex items-start gap-3 p-2.5 -mx-2.5 rounded-xl hover:bg-surface-container-low/90 group transition-colors"
                  >
                    <span className="w-6 h-6 rounded-lg bg-primary-fixed text-primary-dark text-[11px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <h4 className="font-serif font-bold text-sm text-on-surface group-hover:text-primary transition-colors line-clamp-2 leading-snug">
                        {item.title}
                      </h4>
                      <span className="text-[11px] text-on-surface-variant mt-0.5 block">
                        {item.category?.name || "Ngữ Văn"}
                        {item.grade ? ` · Lớp ${item.grade}` : ""}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Practice CTA */}
          <div className="academy-gradient rounded-2xl p-6 text-white shadow-editorial space-y-3.5">
            <span className="material-symbols-outlined text-3xl text-amber-200">quiz</span>
            <h3 className="font-serif text-lg font-bold leading-snug">
              Củng cố kiến thức bằng đề luyện tập
            </h3>
            <p className="text-amber-50/85 text-xs leading-relaxed">
              Vào kho đề đọc hiểu để thử sức với bài tập trắc nghiệm tự chấm và tự luận có hướng dẫn
              từng bước.
            </p>
            <Link
              href="/exams"
              className="inline-flex items-center justify-center gap-1.5 w-full bg-white text-primary-dark font-bold py-2.5 rounded-xl text-xs hover:bg-primary-fixed transition-colors shadow-sm"
            >
              <span>Làm đề ngay</span>
              <span className="material-symbols-outlined text-base">arrow_forward</span>
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
