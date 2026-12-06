import Link from "next/link";
import { SafeImage } from "@/components/SafeImage";
import { serverApi } from "@/lib/api-server";
import { InboxButton } from "@/components/InboxButton";
import { LessonCard } from "@/components/LessonCard";

const LEARNING_PILLARS = [
  {
    icon: "menu_book",
    title: "Bài giảng trọng tâm",
    desc: "Phân tích tác phẩm mạch lạc theo chương trình THCS & THPT."
  },
  {
    icon: "quiz",
    title: "Đề đọc hiểu 2 cột",
    desc: "Văn bản ghim song song câu hỏi, tự chấm trắc nghiệm tức thì."
  },
  {
    icon: "edit_note",
    title: "Tự luận theo khung",
    desc: "Gợi ý lập luận từng bước giúp học sinh viết sâu và đủ ý."
  },
  {
    icon: "workspace_premium",
    title: "Giáo viên chấm bài",
    desc: "Nhận điểm chi tiết và lời khuyên cá nhân hóa sau mỗi bài nộp."
  }
];

export default async function Home() {
  let lessons: any[] = [];
  let blogs: any[] = [];
  let banners: any[] = [];

  try {
    const [blogsRes, lessonsRes, bannersRes] = await Promise.all([
      serverApi.getBlogs({ isActive: true, limit: 3 }),
      serverApi.getLessons({ limit: 8 }),
      serverApi.getBanners()
    ]);
    blogs = blogsRes.data || [];
    lessons = lessonsRes.data || [];
    banners = bannersRes || [];
  } catch (err) {
    console.error("Failed to fetch home page data", err);
  }

  const activeBanner = banners.length > 0 ? banners[0] : null;

  return (
    <div className="space-y-16 md:space-y-24">
      {/* 1. EDITORIAL HERO SECTION */}
      <section className="space-y-6">
        <div className="relative rounded-3xl overflow-hidden bg-surface-container border border-outline-variant/80 shadow-editorial min-h-[380px] md:min-h-[480px] flex items-center">
          <div className="absolute inset-0 z-0">
            <SafeImage
              className="object-cover"
              alt="Ga Tàu Văn Học – Hành trình tri thức"
              src={
                activeBanner?.imageUrl ||
                "https://images.unsplash.com/photo-1457369804613-52c61a468e7d?auto=format&fit=crop&q=80&w=1600"
              }
              fill
              priority
              sizes="100vw"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#FBF8F3] via-[#FBF8F3]/92 to-[#FBF8F3]/25 md:to-transparent z-10" />
          </div>

          <div className="relative z-20 w-full md:w-3/4 lg:w-3/5 p-7 sm:p-10 md:p-14 lg:p-16">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-secondary-fixed text-secondary border border-secondary/20 text-[11px] font-extrabold tracking-[0.16em] uppercase mb-5">
              <span className="w-1.5 h-1.5 rounded-full bg-secondary" />
              Học tập chủ động · Ngữ Văn THCS & THPT
            </span>

            <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl lg:text-[54px] font-bold text-on-surface leading-[1.15] tracking-tight mb-5">
              {activeBanner?.title || (
                <>
                  Hành trình khám phá{" "}
                  <span className="italic text-primary font-semibold">Tri thức Văn học</span>
                </>
              )}
            </h1>

            <p className="text-on-surface-variant text-sm sm:text-base md:text-lg mb-8 max-w-xl leading-relaxed">
              {activeBanner?.subtitle ||
                "Nền tảng học tập chuyên sâu môn Ngữ Văn — kết hợp bài giảng chuẩn mực, kho đề đọc hiểu song song và khung luyện viết tự luận từng bước."}
            </p>

            <div className="flex flex-col sm:flex-row flex-wrap gap-3">
              <Link
                href={activeBanner?.linkUrl || "/lessons"}
                className="inline-flex items-center justify-center gap-2 cta-gradient text-white px-7 py-3.5 rounded-xl font-bold text-sm shadow-md hover:opacity-95 transition-all"
              >
                <span>Khám phá bài học</span>
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </Link>
              <Link
                href="/exams"
                className="inline-flex items-center justify-center gap-2 bg-secondary text-white px-6 py-3.5 rounded-xl font-bold text-sm shadow-sm hover:bg-secondary-dark transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">quiz</span>
                <span>Vào kho luyện đề</span>
              </Link>
              <InboxButton />
            </div>
          </div>
        </div>

        {/* 4 Learning Pillars */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {LEARNING_PILLARS.map((item) => (
            <div
              key={item.title}
              className="bg-white rounded-2xl p-5 border border-outline-variant/80 shadow-sm flex items-start gap-3.5"
            >
              <div className="w-10 h-10 rounded-xl bg-primary-fixed text-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[22px]">{item.icon}</span>
              </div>
              <div>
                <h2 className="font-bold text-on-surface text-sm">{item.title}</h2>
                <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 2. FEATURED LESSONS */}
      <section>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-8 gap-4">
          <div>
            <span className="text-secondary font-extrabold tracking-[0.16em] text-[11px] uppercase">
              Bài học trọng tâm
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl md:text-4xl font-bold text-on-surface mt-1.5">
              Bài học mới cập nhật
            </h2>
          </div>
          <Link
            href="/lessons"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-surface-container-low border border-outline-variant text-primary text-xs sm:text-sm font-bold hover:bg-primary-fixed transition-colors"
          >
            <span>Xem tất cả bài học</span>
            <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
          </Link>
        </div>

        {lessons.length === 0 ? (
          <div className="text-center py-14 text-on-surface-variant font-medium text-sm bg-white border border-dashed border-outline-variant rounded-2xl">
            Chưa có bài học nào được đăng tải.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {lessons.map((lesson: any) => (
              <LessonCard key={lesson.id} lesson={lesson} />
            ))}
          </div>
        )}
      </section>

      {/* 3. EXAM STUDIO SPOTLIGHT */}
      <section className="relative overflow-hidden rounded-3xl academy-gradient text-white p-8 md:p-12 shadow-editorial">
        <div className="absolute -right-20 -top-20 w-72 h-72 rounded-full bg-white/10 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-2xl space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-amber-100 text-[11px] font-bold uppercase tracking-[0.18em]">
              <span className="material-symbols-outlined text-sm">auto_stories</span>
              Trạm luyện đề tương tác
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl md:text-4xl font-bold leading-snug">
              Luyện đề đọc hiểu chuẩn cấu trúc — chấm điểm tức thì
            </h2>
            <p className="text-amber-50/90 text-sm md:text-base leading-relaxed">
              Đọc ngữ liệu ghim song song cùng câu hỏi trắc nghiệm và tự luận gợi ý từng bước. Hỗ trợ
              cả chế độ Luyện tập xem đáp án và Kiểm tra nghiêm ngặt có đồng hồ đếm ngược.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              href="/exams"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-white text-primary-dark font-extrabold text-sm shadow-lg hover:bg-primary-fixed transition-colors"
            >
              <span>Thử sức ngay</span>
              <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
            </Link>
            <Link
              href="/courses"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/15 border border-white/25 text-white font-bold text-sm hover:bg-white/25 transition-colors"
            >
              Xem khóa học
            </Link>
          </div>
        </div>
      </section>

      {/* 4. EDITORIAL KNOWLEDGE BLOG */}
      <section>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-8 gap-4">
          <div>
            <span className="text-secondary font-extrabold tracking-[0.16em] text-[11px] uppercase">
              Bí quyết học tập
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl md:text-4xl font-bold text-on-surface mt-1.5">
              Blog kiến thức Ngữ Văn
            </h2>
          </div>
          <Link
            href="/blogs"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-surface-container-low border border-outline-variant text-primary text-xs sm:text-sm font-bold hover:bg-primary-fixed transition-colors"
          >
            <span>Xem tất cả bài viết</span>
            <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
          </Link>
        </div>

        {blogs.length === 0 ? (
          <div className="text-center py-14 text-on-surface-variant bg-white rounded-2xl border border-outline-variant border-dashed text-sm">
            Chưa có bài viết kiến thức nào.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
            {blogs.map((blog: any) => (
              <Link
                key={blog.id}
                href={`/blogs/${blog.id}`}
                className="group bg-white rounded-2xl overflow-hidden border border-outline-variant/80 shadow-editorial hover:shadow-editorial-hover hover:-translate-y-1 transition-all flex flex-col"
              >
                <div className="aspect-[16/10] overflow-hidden bg-surface-container-low relative">
                  <SafeImage
                    src={
                      blog.imageUrl ||
                      "https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&q=80&w=800"
                    }
                    alt={blog.title}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="p-6 flex flex-col flex-1">
                  <div className="flex items-center gap-2 text-[11px] font-bold text-secondary uppercase tracking-wider mb-2.5">
                    <span>Kiến thức Văn học</span>
                    <span className="text-outline">•</span>
                    <span className="text-on-surface-variant font-semibold">
                      {new Date(blog.createdAt).toLocaleDateString("vi-VN")}
                    </span>
                  </div>
                  <h3 className="font-serif text-lg md:text-xl font-bold text-on-surface mb-2.5 group-hover:text-primary transition-colors line-clamp-2 leading-snug">
                    {blog.title}
                  </h3>
                  <p className="text-on-surface-variant line-clamp-3 text-sm leading-relaxed mb-5">
                    {blog.excerpt ||
                      (blog.content || "").replace(/<[^>]*>?/gm, "").substring(0, 150) + "..."}
                  </p>
                  <span className="mt-auto inline-flex items-center gap-1.5 text-primary font-bold text-xs uppercase tracking-wider group-hover:gap-2.5 transition-all">
                    Đọc tiếp
                    <span className="material-symbols-outlined text-sm">arrow_forward</span>
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
