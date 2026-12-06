"use client";

import { useEffect, useState } from "react";
import { api, Course } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import { Protected } from "@/components/Protected";
import Link from "next/link";
import { ErrorMessage } from "@/components/ui";
import { SafeImage } from "@/components/SafeImage";

export default function MyCoursesPage() {
  const { user } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    let mounted = true;
    setLoading(true);
    api
      .getMyCourses()
      .then((data) => {
        if (mounted) setCourses(data);
      })
      .catch((err: any) => {
        if (mounted) setError(err?.message || "Không thể tải khóa học của bạn.");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [user]);

  return (
    <Protected>
      <div className="space-y-10 py-4">
        <header className="rounded-3xl paper-pattern border border-outline-variant/80 p-8 md:p-10 space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary-fixed text-secondary text-[11px] font-extrabold uppercase tracking-wider">
            <span className="material-symbols-outlined text-sm">school</span>
            Học tập cá nhân
          </div>
          <h1 className="font-serif text-3xl md:text-4xl font-bold text-on-surface">
            Khóa học của tôi
          </h1>
          <p className="text-on-surface-variant max-w-2xl text-sm md:text-base leading-relaxed">
            Nơi lưu trữ tất cả các khóa học bạn đã tham gia. Tiếp tục hành trình chinh phục môn Ngữ
            Văn cùng Ga Tàu Văn Học nhé!
          </p>
        </header>

        <ErrorMessage message={error} />

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-white rounded-2xl border border-outline-variant h-80 animate-pulse"
              />
            ))}
          </div>
        ) : courses.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {courses.map((course) => (
              <div
                key={course.id}
                className="group bg-white rounded-2xl overflow-hidden border border-outline-variant/80 shadow-editorial hover:shadow-editorial-hover hover:-translate-y-1 transition-all duration-300 flex flex-col"
              >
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
                      <span className="material-symbols-outlined text-4xl text-outline">school</span>
                    </div>
                  )}
                  <div className="absolute top-3 left-3">
                    <span className="px-3 py-1 bg-secondary text-white text-[10px] font-extrabold uppercase tracking-wider rounded-lg shadow-sm">
                      Đã sở hữu
                    </span>
                  </div>
                </div>

                <div className="p-6 space-y-4 flex flex-col flex-1">
                  <h2 className="font-serif text-xl font-bold text-on-surface line-clamp-2 group-hover:text-primary transition-colors">
                    {course.title}
                  </h2>

                  <Link
                    href={`/courses/${course.slug}`}
                    className="mt-auto block w-full py-3 bg-primary text-white text-center rounded-xl text-sm font-bold hover:bg-primary-dark transition-colors shadow-sm"
                  >
                    Tiếp tục học →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 bg-white rounded-3xl border border-dashed border-outline-variant space-y-4">
            <span className="material-symbols-outlined text-5xl text-outline block">history_edu</span>
            <h2 className="font-serif text-xl font-bold text-on-surface">
              Bạn chưa tham gia khóa học nào
            </h2>
            <p className="text-sm text-on-surface-variant">
              Khám phá thư viện khóa học chuyên sâu hoặc thử sức tại Kho đề luyện thi ngay.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link
                href="/courses"
                className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-white rounded-xl text-sm font-bold hover:bg-primary-dark transition-colors"
              >
                Xem khóa học
                <span className="material-symbols-outlined text-base">arrow_forward</span>
              </Link>
              <Link
                href="/exams"
                className="inline-flex items-center gap-2 px-6 py-3 bg-secondary text-white rounded-xl text-sm font-bold hover:bg-secondary-dark transition-colors"
              >
                Vào kho đề
              </Link>
            </div>
          </div>
        )}
      </div>
    </Protected>
  );
}
