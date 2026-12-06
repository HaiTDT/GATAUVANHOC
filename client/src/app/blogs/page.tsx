import Link from "next/link";
import { SafeImage } from "@/components/SafeImage";
import { serverApi } from "@/lib/api-server";

const LITERATURE_FALLBACK_IMG =
  "https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&q=80&w=1000";

export default async function BlogsPage({
  searchParams
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedParams = await searchParams;
  const page = Number(resolvedParams?.page) || 1;
  const search = typeof resolvedParams?.search === "string" ? resolvedParams.search.trim() : "";

  let blogs: any[] = [];
  let totalPages = 1;

  try {
    const res = await serverApi.getBlogs({
      isActive: true,
      page,
      limit: 9,
      search: search || undefined
    });
    blogs = res.data || [];
    totalPages = res.meta?.totalPages || 1;
  } catch (err) {
    console.error("Failed to fetch blogs", err);
  }

  return (
    <div className="pb-20">
      {/* Editorial Hero */}
      <section className="relative min-h-[280px] md:min-h-[340px] w-full overflow-hidden border-b border-outline-variant/80 flex items-center">
        <SafeImage
          src="https://images.unsplash.com/photo-1457369804613-52c61a468e7d?auto=format&fit=crop&q=80&w=1600"
          alt="Blog kiến thức Ga Tàu Văn Học"
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#261C15]/90 via-[#4B2E1B]/75 to-[#2D5F52]/55" />
        <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-14">
          <div className="max-w-2xl space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/15 backdrop-blur-sm text-amber-100 text-[11px] font-extrabold tracking-[0.16em] uppercase">
              Kết nối & chia sẻ tri thức
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl font-bold text-white leading-tight">
              Bản Tin <span className="italic text-amber-200 font-semibold">Ga Tàu Văn Học</span>
            </h1>
            <p className="text-amber-50/90 text-sm md:text-base max-w-xl leading-relaxed">
              Tổng hợp bài phân tích chuyên sâu, phương pháp làm văn nghị luận, kỹ năng đọc hiểu và
              kinh nghiệm ôn thi Ngữ Văn hiệu quả.
            </p>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
        {/* Toolbar & Functional Search */}
        <div className="flex flex-col md:flex-row justify-between items-stretch md:items-end mb-10 gap-6">
          <div>
            <nav className="flex items-center gap-1.5 text-on-surface-variant text-xs font-semibold mb-2">
              <Link href="/" className="hover:text-primary transition-colors">
                Trang chủ
              </Link>
              <span className="material-symbols-outlined text-sm text-outline">chevron_right</span>
              <span className="text-primary font-bold">Blog kiến thức</span>
            </nav>
            <h2 className="font-serif text-2xl md:text-3xl font-bold text-on-surface">
              {search ? `Kết quả cho “${search}”` : "Khám phá bài viết"}
            </h2>
          </div>

          <form method="GET" action="/blogs" className="relative w-full md:w-80 flex gap-2">
            <div className="relative flex-1">
              <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-outline text-lg">
                search
              </span>
              <input
                type="text"
                name="search"
                defaultValue={search}
                placeholder="Tìm kiếm bài viết..."
                className="w-full bg-white border border-outline-variant rounded-xl pl-10 pr-4 py-2.5 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/15 focus:border-primary"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-dark transition-colors shrink-0"
            >
              Tìm
            </button>
          </form>
        </div>

        {/* Blog Grid */}
        {blogs.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-3xl border border-dashed border-outline-variant">
            <span className="material-symbols-outlined text-5xl text-outline mb-3 block">
              article
            </span>
            <h3 className="font-serif text-xl font-bold text-on-surface mb-1">
              Chưa tìm thấy bài viết phù hợp
            </h3>
            <p className="text-sm text-on-surface-variant mb-4">
              {search
                ? "Thử từ khóa khác hoặc quay lại danh sách tất cả bài viết."
                : "Chúng tôi đang cập nhật thêm nội dung mới. Vui lòng quay lại sau."}
            </p>
            {search && (
              <Link
                href="/blogs"
                className="inline-flex px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-bold"
              >
                Xem tất cả bài viết
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {blogs.map((blog: any) => (
              <Link
                key={blog.id}
                href={`/blogs/${blog.id}`}
                className="group bg-white rounded-2xl overflow-hidden border border-outline-variant/80 shadow-editorial hover:shadow-editorial-hover hover:-translate-y-1 hover:border-primary/40 transition-all flex flex-col"
              >
                <div className="aspect-[16/10] overflow-hidden bg-surface-container-low relative">
                  <SafeImage
                    src={blog.imageUrl || LITERATURE_FALLBACK_IMG}
                    alt={blog.title}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-3 left-3 z-10">
                    <span className="px-2.5 py-1 bg-white/95 backdrop-blur-sm text-secondary text-[10px] font-extrabold uppercase tracking-wider rounded-lg shadow-sm border border-secondary/15">
                      Kiến thức Văn học
                    </span>
                  </div>
                </div>

                <div className="p-6 flex flex-col flex-1">
                  <div className="flex items-center gap-2 text-[11px] font-bold text-on-surface-variant mb-2.5">
                    <span>{new Date(blog.createdAt).toLocaleDateString("vi-VN")}</span>
                    <span className="text-outline">•</span>
                    <span className="text-secondary">Bí quyết ôn thi</span>
                  </div>
                  <h3 className="font-serif text-xl font-bold text-on-surface mb-2.5 group-hover:text-primary transition-colors line-clamp-2 leading-snug">
                    {blog.title}
                  </h3>
                  <p className="text-on-surface-variant line-clamp-3 text-sm leading-relaxed mb-5">
                    {blog.excerpt ||
                      (blog.content || "").replace(/<[^>]*>?/gm, "").substring(0, 150) + "..."}
                  </p>
                  <div className="mt-auto pt-3.5 border-t border-outline-variant/60 flex items-center text-primary font-bold text-xs gap-1.5 group-hover:gap-2.5 transition-all uppercase tracking-wider">
                    Đọc tiếp
                    <span className="material-symbols-outlined text-sm">arrow_forward</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-14 flex justify-center items-center gap-2">
            <Link
              href={
                page > 1
                  ? `/blogs?page=${page - 1}${search ? `&search=${encodeURIComponent(search)}` : ""}`
                  : "#"
              }
              className={`w-10 h-10 rounded-xl border border-outline-variant bg-white flex items-center justify-center text-primary transition-colors ${
                page === 1 ? "opacity-35 pointer-events-none" : "hover:bg-primary-fixed"
              }`}
            >
              <span className="material-symbols-outlined">chevron_left</span>
            </Link>

            {Array.from({ length: totalPages }).map((_, i) => (
              <Link
                key={i}
                href={`/blogs?page=${i + 1}${search ? `&search=${encodeURIComponent(search)}` : ""}`}
                className={`flex items-center justify-center w-10 h-10 rounded-xl font-bold text-sm transition-all ${
                  page === i + 1
                    ? "bg-primary text-white shadow-sm"
                    : "bg-white border border-outline-variant text-on-surface-variant hover:bg-surface-container-low"
                }`}
              >
                {i + 1}
              </Link>
            ))}

            <Link
              href={
                page < totalPages
                  ? `/blogs?page=${page + 1}${search ? `&search=${encodeURIComponent(search)}` : ""}`
                  : "#"
              }
              className={`w-10 h-10 rounded-xl border border-outline-variant bg-white flex items-center justify-center text-primary transition-colors ${
                page === totalPages ? "opacity-35 pointer-events-none" : "hover:bg-primary-fixed"
              }`}
            >
              <span className="material-symbols-outlined">chevron_right</span>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
