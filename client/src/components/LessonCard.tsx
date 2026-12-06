"use client";

import Link from "next/link";
import { type Lesson } from "@/lib/api";
import { SafeImage } from "@/components/SafeImage";

export function LessonCard({ lesson }: { lesson: Lesson }) {
  return (
    <Link
      href={`/lessons/${lesson.id}`}
      className="group relative flex flex-col bg-white rounded-2xl overflow-hidden transition-all duration-300 border border-outline-variant/80 shadow-editorial hover:shadow-editorial-hover hover:-translate-y-1 hover:border-primary/40"
    >
      <div className="aspect-[16/10] w-full relative overflow-hidden bg-surface-container-low">
        <SafeImage
          alt={lesson.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          src={
            lesson.imageUrl ||
            "https://images.unsplash.com/photo-1457369804613-52c61a468e7d?auto=format&fit=crop&q=80"
          }
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 768px) 50vw, 33vw"
        />

        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <span className="bg-primary/95 backdrop-blur-sm text-white px-2.5 py-1 rounded-lg text-[10px] font-bold tracking-wide shadow-sm">
            {lesson.category?.name || "Bài học"}
          </span>
          {lesson.grade && (
            <span className="bg-white/95 backdrop-blur-sm text-secondary border border-secondary/20 px-2.5 py-1 rounded-lg text-[10px] font-bold shadow-sm">
              Lớp {lesson.grade}
            </span>
          )}
        </div>
      </div>

      <div className="p-5 flex flex-col flex-1">
        <h3 className="text-on-surface font-headline font-bold text-base md:text-[17px] leading-snug line-clamp-2 mb-2 group-hover:text-primary transition-colors">
          {lesson.title}
        </h3>
        <p className="text-xs md:text-sm text-on-surface-variant line-clamp-2 leading-relaxed mb-4">
          {lesson.description ||
            "Khám phá kiến thức trọng tâm, phân tích tác phẩm và luyện kỹ năng làm bài Ngữ Văn."}
        </p>

        <div className="flex items-center justify-between mt-auto border-t border-outline-variant/60 pt-3.5">
          <span className="inline-flex items-center gap-1 text-primary text-xs font-bold group-hover:gap-2 transition-all">
            <span>Vào học</span>
            <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
          </span>
          {lesson.videoUrl && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-secondary-fixed text-secondary text-[11px] font-bold">
              <span className="material-symbols-outlined text-[13px]">play_circle</span>
              Video
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
