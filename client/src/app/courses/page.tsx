import Link from "next/link";
import { serverApi } from "@/lib/api-server";
import { SafeImage } from "@/components/SafeImage";

export default async function CoursesPage() {
  let courses: any[] = [];
  try {
    courses = await serverApi.getCourses();
  } catch (err) {
    console.error("Failed to fetch courses", err);
  }

  return (
    <div className="space-y-12">
      <header className="rounded-3xl paper-pattern border border-outline-variant/80 p-8 md:p-14 text-center space-y-4">
        <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-secondary-fixed text-secondary text-[11px] font-extrabold uppercase tracking-[0.16em]">
          Lộ trình bài bản · Có giáo viên đồng hành
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl font-bold text-on-surface tracking-tight">
          Khóa Học <span className="italic text-primary">Ngữ Văn Chuyên Sâu</span>
        </h1>
        <p className="text-on-surface-variant max-w-2xl mx-auto text-sm sm:text-base md:text-lg leading-relaxed">
          Nâng cao năng lực cảm thụ và làm bài với lộ trình luyện đề, chấm sửa chi tiết và hướng dẫn
          từng bước từ giáo viên Ga Tàu Văn Học.
        </p>
      </header>

      {courses.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-3xl border border-dashed border-outline-variant shadow-sm">
          <span className="material-symbols-outlined text-5xl text-outline mb-3 block">school</span>
          <p className="text-on-surface-variant font-medium text-sm">
            Hiện chưa có khóa học nào được mở. Vui lòng quay lại sau!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {courses.map((course: any) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      )}
    </div>
  );
}

function CourseCard({ course }: { course: any }) {
  const courseSlugOrId = encodeURIComponent(course.slug || course.id);
  const isFree = course.price === 0;

  return (
    <article className="group bg-white rounded-2xl overflow-hidden border border-outline-variant/80 shadow-editorial hover:shadow-editorial-hover hover:-translate-y-1 hover:border-primary/40 transition-all duration-300 flex flex-col">
      <div className="relative aspect-[16/10] overflow-hidden bg-surface-container-low">
        {course.imageUrl ? (
          <SafeImage
            src={course.imageUrl}
            alt={course.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 768px) 50vw, 33vw"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <span className="material-symbols-outlined text-5xl text-outline">school</span>
          </div>
        )}

        <div
          className={`absolute top-3.5 right-3.5 px-3 py-1 rounded-lg text-xs font-extrabold shadow-sm backdrop-blur-sm ${
            isFree
              ? "bg-secondary text-white"
              : "bg-white/95 text-primary-dark border border-outline-variant"
          }`}
        >
          {isFree
            ? "MIỄN PHÍ"
            : new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(
                course.price
              )}
        </div>
      </div>

      <div className="p-6 space-y-3 flex flex-col flex-1">
        <h2 className="font-serif text-xl font-bold text-on-surface line-clamp-2 leading-snug group-hover:text-primary transition-colors">
          {course.title}
        </h2>
        <p className="text-on-surface-variant text-sm line-clamp-3 leading-relaxed flex-1">
          {course.description ||
            "Khóa học chuyên sâu giúp học sinh nắm vững kiến thức trọng tâm và rèn kỹ năng làm bài Ngữ Văn."}
        </p>

        <div className="pt-4 flex items-center justify-between border-t border-outline-variant/60 mt-auto">
          <div className="flex items-center gap-1.5 text-secondary text-xs font-bold">
            <span className="material-symbols-outlined text-[16px]">verified</span>
            <span>Có giáo viên chấm bài</span>
          </div>
          <Link
            href={`/courses/${courseSlugOrId}`}
            className="px-5 py-2 bg-primary text-white rounded-xl text-xs font-bold hover:bg-primary-dark transition-colors shadow-sm"
          >
            Xem chi tiết
          </Link>
        </div>
      </div>
    </article>
  );
}
