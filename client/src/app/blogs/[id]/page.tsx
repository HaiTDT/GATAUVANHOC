import Link from "next/link";
import { SafeImage } from "@/components/SafeImage";
import { serverApi } from "@/lib/api-server";
import { cleanPlainExcerpt, processArticleHtml } from "@/lib/article-utils";
import {
  ArticleBodyReader,
  ReadingProgressBar,
  ShareArticleButton,
  TableOfContentsCard
} from "@/components/ArticleReaderTools";

export const revalidate = 180;

const LITERATURE_FALLBACK_IMG =
  "https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&q=80&w=1400";

export default async function BlogDetailPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let blog: any = null;
  let relatedBlogs: any[] = [];

  try {
    const [blogRes, relatedRes] = await Promise.all([
      serverApi.getBlog(id),
      serverApi.getBlogs({ isActive: true, limit: 5 }).catch(() => ({ data: [] }))
    ]);
    blog = blogRes;
    relatedBlogs = (relatedRes.data || []).filter((b: any) => b.id !== id).slice(0, 4);
  } catch (err) {
    console.error("Failed to fetch blog details", err);
  }

  if (!blog) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center space-y-5">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-primary-fixed text-primary flex items-center justify-center">
          <span className="material-symbols-outlined text-3xl">menu_book</span>
        </div>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-on-surface">
          Không tìm thấy bài viết
        </h1>
        <p className="text-sm text-on-surface-variant">
          Bài viết có thể đã được di chuyển hoặc tạm ẩn. Mời bạn khám phá các bài chia sẻ khác.
        </p>
        <Link
          href="/blogs"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full cta-gradient text-white text-sm font-bold shadow-sm hover:opacity-95 transition-opacity"
        >
          <span className="material-symbols-outlined text-base">arrow_back</span>
          Quay lại Blog kiến thức
        </Link>
      </div>
    );
  }

  const processed = processArticleHtml(blog.content);
  const excerpt = cleanPlainExcerpt(blog.excerpt);
  const formattedDate = new Date(blog.createdAt).toLocaleDateString("vi-VN", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });

  return (
    <div className="pb-20">
      <ReadingProgressBar />

      {/* Warm Editorial Masthead (Paper Texture + Crisp Dark Ink Typography) */}
      <section className="relative paper-pattern border-b border-outline-variant/80 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary-fixed/40 via-transparent to-secondary-fixed/30"
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-10 md:pt-12 md:pb-14">
          <div className="max-w-4xl">
            {/* Breadcrumb */}
            <nav
              aria-label="Đường dẫn"
              className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-on-surface-variant mb-5 print:hidden"
            >
              <Link href="/" className="hover:text-primary transition-colors">
                Trang chủ
              </Link>
              <span className="material-symbols-outlined text-sm text-outline">chevron_right</span>
              <Link href="/blogs" className="hover:text-primary transition-colors">
                Blog kiến thức
              </Link>
              <span className="material-symbols-outlined text-sm text-outline">chevron_right</span>
              <span className="text-primary font-bold line-clamp-1 max-w-[260px] sm:max-w-md">
                {blog.title}
              </span>
            </nav>

            {/* Category & Meta Pills */}
            <div className="flex flex-wrap items-center gap-2.5 mb-5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary-fixed text-secondary text-[11px] font-extrabold uppercase tracking-[0.14em]">
                <span className="w-1.5 h-1.5 rounded-full bg-secondary" />
                Kiến thức Văn học
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/85 border border-outline-variant/80 text-on-surface-variant text-xs font-semibold">
                <span className="material-symbols-outlined text-[15px] text-primary">schedule</span>
                {processed.readingMinutes} phút đọc
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/85 border border-outline-variant/80 text-on-surface-variant text-xs font-semibold">
                <span className="material-symbols-outlined text-[15px] text-accent">
                  calendar_today
                </span>
                {formattedDate}
              </span>
            </div>

            {/* Serif Headline */}
            <h1 className="font-serif text-3xl sm:text-4xl md:text-[46px] font-bold text-on-surface leading-[1.18] tracking-[-0.015em]">
              {blog.title}
            </h1>

            {/* Editorial Author Bar */}
            <div className="mt-7 pt-6 border-t border-outline-variant/70 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-2xl academy-gradient text-white flex items-center justify-center font-serif font-bold text-base shadow-sm shrink-0">
                  GT
                </div>
                <div>
                  <p className="text-sm font-bold text-on-surface leading-tight">
                    Ban biên tập Ga Tàu Văn Học
                  </p>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    Chuyên mục phân tích tác phẩm & phương pháp ôn thi Ngữ Văn
                  </p>
                </div>
              </div>

              <div className="print:hidden">
                <ShareArticleButton />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content + Sticky Sidebar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 md:pt-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 xl:gap-11 items-start">
          {/* Primary Reading Column */}
          <div className="lg:col-span-8 space-y-7">
            {/* Crisp Framed Cover Image Plate */}
            {blog.imageUrl && (
              <figure className="rounded-3xl overflow-hidden bg-white border border-outline-variant/80 shadow-editorial">
                <div className="relative aspect-[16/9] w-full bg-surface-container-low">
                  <SafeImage
                    src={blog.imageUrl}
                    alt={blog.title}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 66vw"
                    className="object-cover"
                  />
                </div>
                <figcaption className="px-5 py-2.5 bg-surface-container-low/70 border-t border-outline-variant/60 flex items-center justify-between text-[11px] font-medium text-on-surface-variant">
                  <span className="truncate">{blog.title}</span>
                  <span className="shrink-0 ml-3 uppercase tracking-wider text-outline font-bold">
                    Ga Tàu Văn Học
                  </span>
                </figcaption>
              </figure>
            )}

            {/* Main Paper Article Card */}
            <article className="bg-white rounded-3xl border border-outline-variant/80 shadow-editorial overflow-hidden">
              <ArticleBodyReader
                html={processed.html}
                contentClassName="blog-content"
                excerpt={excerpt}
              />

              {/* End-of-Article Tags & Editorial Sign-off */}
              <footer className="px-6 sm:px-10 md:px-14 pb-10 pt-6 border-t border-outline-variant/60 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-outline mr-1">
                      Chủ đề:
                    </span>
                    {["Ngữ Văn", "Đọc hiểu", "Nghị luận"].map((tag) => (
                      <Link
                        key={tag}
                        href={`/blogs?search=${encodeURIComponent(tag)}`}
                        className="px-3.5 py-1 bg-surface-container-low hover:bg-primary-fixed text-primary-dark rounded-full text-xs font-bold border border-outline-variant/60 transition-colors"
                      >
                        #{tag}
                      </Link>
                    ))}
                  </div>
                  <div className="print:hidden">
                    <ShareArticleButton />
                  </div>
                </div>

                {/* Editorial Author Card */}
                <div className="rounded-2xl bg-gradient-to-br from-surface-container-low to-white border border-outline-variant/75 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
                  <div className="flex items-start gap-3.5">
                    <div className="w-11 h-11 rounded-2xl bg-primary-fixed text-primary-dark flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-2xl">auto_stories</span>
                    </div>
                    <div>
                      <p className="font-serif font-bold text-base text-on-surface">
                        Cảm ơn bạn đã dừng chân tại Ga Tàu Văn Học
                      </p>
                      <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                        Áp dụng ngay kiến thức vừa đọc vào bài tập thực hành hoặc khám phá thêm các
                        chuyên đề khác.
                      </p>
                    </div>
                  </div>
                  <Link
                    href="/blogs"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-outline-variant text-xs font-bold text-primary hover:border-primary/50 hover:bg-primary-fixed/40 transition-colors shrink-0"
                  >
                    <span className="material-symbols-outlined text-base">arrow_back</span>
                    Tất cả bài viết
                  </Link>
                </div>
              </footer>
            </article>
          </div>

          {/* Sticky Right Sidebar */}
          <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24 print:hidden">
            {/* Auto-generated Table of Contents (renders when >= 2 headings exist) */}
            <TableOfContentsCard items={processed.toc} title="Mục lục bài viết" />

            {/* Related Articles */}
            <div className="bg-white rounded-2xl p-6 border border-outline-variant/80 shadow-editorial">
              <div className="flex items-center justify-between pb-3.5 mb-4 border-b border-outline-variant/60">
                <h3 className="font-serif text-lg font-bold text-on-surface flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-[20px]">
                    library_books
                  </span>
                  Bài viết liên quan
                </h3>
                <Link
                  href="/blogs"
                  className="text-[11px] font-bold text-primary hover:underline uppercase tracking-wider"
                >
                  Xem thêm
                </Link>
              </div>

              {relatedBlogs.length === 0 ? (
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  Chưa có bài viết liên quan. Bạn có thể xem thêm các bài giảng chuyên sâu trong kho
                  bài học.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {relatedBlogs.map((item: any) => (
                    <Link
                      key={item.id}
                      href={`/blogs/${item.id}`}
                      className="flex gap-3.5 p-2 -mx-2 rounded-xl hover:bg-surface-container-low/90 group items-center transition-colors"
                    >
                      <div className="w-[82px] h-[64px] rounded-xl overflow-hidden flex-shrink-0 bg-surface-container-low relative border border-outline-variant/60">
                        <SafeImage
                          src={item.imageUrl || LITERATURE_FALLBACK_IMG}
                          alt={item.title}
                          fill
                          sizes="82px"
                          className="object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="font-serif font-bold text-on-surface text-[14px] line-clamp-2 group-hover:text-primary transition-colors leading-snug">
                          {item.title}
                        </h4>
                        <span className="text-[11px] font-medium text-on-surface-variant mt-1 inline-flex items-center gap-1">
                          <span className="material-symbols-outlined text-[13px] text-outline">
                            calendar_today
                          </span>
                          {new Date(item.createdAt).toLocaleDateString("vi-VN")}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Study Action CTA */}
            <div className="academy-gradient rounded-2xl p-6 sm:p-7 text-white shadow-editorial space-y-4 relative overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-8 -top-8 w-32 h-32 rounded-full bg-white/10 blur-xl"
              />
              <div className="w-11 h-11 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center">
                <span className="material-symbols-outlined text-2xl text-amber-200">quiz</span>
              </div>
              <div className="space-y-1.5">
                <h3 className="font-serif text-xl font-bold leading-snug">
                  Thực hành đọc hiểu ngay hôm nay
                </h3>
                <p className="text-amber-50/85 text-xs sm:text-sm leading-relaxed">
                  Luyện tập trực tiếp với kho đề song song, chấm trắc nghiệm tự động và nhận xét tự
                  luận chi tiết từ cô.
                </p>
              </div>
              <div className="space-y-2 pt-1">
                <Link
                  href="/exams"
                  className="inline-flex items-center justify-center gap-2 w-full bg-white text-primary-dark font-bold py-2.5 rounded-xl text-sm hover:bg-primary-fixed transition-colors shadow-sm"
                >
                  <span>Vào Kho đề luyện thi</span>
                  <span className="material-symbols-outlined text-base">arrow_forward</span>
                </Link>
                <Link
                  href="/lessons"
                  className="inline-flex items-center justify-center gap-1.5 w-full bg-white/10 hover:bg-white/20 text-white font-semibold py-2 rounded-xl text-xs transition-colors border border-white/15"
                >
                  <span>Khám phá Kho bài học</span>
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
