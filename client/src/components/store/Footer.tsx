"use client";

import Link from "next/link";
import { useState } from "react";

export function Footer() {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail("");
  };

  return (
    <footer className="bg-[#261C15] text-[#E9DFD2] w-full pt-14 pb-24 md:pb-10 mt-auto border-t border-white/10">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-white/10">
          {/* Brand Column */}
          <div className="space-y-4">
            <div>
              <div className="font-serif text-2xl font-bold text-[#FBF8F3] tracking-tight">
                Ga Tàu Văn Học
              </div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-accent mt-1">
                Học Văn chủ động · Vững bước tương lai
              </p>
            </div>
            <p className="text-[#C7B9AA] text-sm leading-relaxed">
              Nền tảng học tập và luyện đề Ngữ Văn chuyên sâu, giúp học sinh rèn kỹ năng đọc hiểu,
              lập dàn ý tự luận theo khung và nhận phản hồi sát sao từ giáo viên.
            </p>
            <div className="flex items-center gap-2.5 pt-1">
              <a
                href={process.env.NEXT_PUBLIC_MESSENGER_URL || "https://www.facebook.com/profile.php?id=61550663735955"}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-primary text-xs font-semibold text-white transition-colors inline-flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[16px]">forum</span>
                Messenger
              </a>
              <a
                href={process.env.NEXT_PUBLIC_ZALO_URL || "https://zalo.me/0325831185"}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-secondary text-xs font-semibold text-white transition-colors inline-flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[16px]">chat</span>
                Zalo 0325 831 185
              </a>
            </div>
          </div>

          {/* Learning Links */}
          <div>
            <h4 className="font-bold text-[#FBF8F3] mb-4 uppercase tracking-[0.15em] text-xs">
              Học tập & Luyện đề
            </h4>
            <ul className="space-y-2.5 text-sm text-[#C7B9AA]">
              <li>
                <Link className="hover:text-white transition-colors" href="/lessons">
                  Kho bài học Ngữ Văn
                </Link>
              </li>
              <li>
                <Link className="hover:text-white transition-colors" href="/exams">
                  Kho đề đọc hiểu & kiểm tra
                </Link>
              </li>
              <li>
                <Link className="hover:text-white transition-colors" href="/courses">
                  Khóa học chuyên sâu
                </Link>
              </li>
              <li>
                <Link className="hover:text-white transition-colors" href="/blogs">
                  Blog kiến thức & bí quyết thi
                </Link>
              </li>
            </ul>
          </div>

          {/* Student Support */}
          <div>
            <h4 className="font-bold text-[#FBF8F3] mb-4 uppercase tracking-[0.15em] text-xs">
              Dành cho học sinh
            </h4>
            <ul className="space-y-2.5 text-sm text-[#C7B9AA]">
              <li>
                <Link className="hover:text-white transition-colors" href="/learning-progress">
                  Bảng tiến độ học tập
                </Link>
              </li>
              <li>
                <Link className="hover:text-white transition-colors" href="/my-courses">
                  Khóa học của tôi
                </Link>
              </li>
              <li>
                <Link className="hover:text-white transition-colors" href="/assignments">
                  Trung tâm bài tập
                </Link>
              </li>
              <li>
                <Link className="hover:text-white transition-colors" href="/login">
                  Đăng nhập / Đăng ký
                </Link>
              </li>
            </ul>
          </div>

          {/* Newsletter */}
          <div>
            <h4 className="font-bold text-[#FBF8F3] mb-4 uppercase tracking-[0.15em] text-xs">
              Nhận tài liệu ôn thi
            </h4>
            <p className="text-[#C7B9AA] text-sm mb-4 leading-relaxed">
              Nhận bộ đề đọc hiểu và dàn ý nghị luận mới mỗi tuần hoàn toàn miễn phí.
            </p>
            {subscribed ? (
              <div className="p-3.5 rounded-xl bg-secondary/30 border border-secondary-fixed/30 text-secondary-fixed text-xs font-semibold flex items-center gap-2">
                <span className="material-symbols-outlined text-base">check_circle</span>
                Đã ghi nhận email của bạn!
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="flex gap-2">
                <input
                  className="bg-white/10 border border-white/15 rounded-xl px-3.5 py-2.5 text-sm flex-1 text-white placeholder:text-[#A99B8C] focus:outline-none focus:border-accent"
                  placeholder="Email của bạn..."
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <button
                  type="submit"
                  aria-label="Đăng ký nhận tài liệu"
                  className="bg-primary hover:bg-accent text-white px-4 py-2.5 rounded-xl transition-colors font-bold text-sm shrink-0"
                >
                  <span className="material-symbols-outlined text-[18px]">send</span>
                </button>
              </form>
            )}
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-[#9C8D7E]">
          <p>© 2026 Ga Tàu Văn Học. Thiết kế vì hành trình chinh phục môn Ngữ Văn.</p>
          <p>Đồng hành cùng học sinh THCS & THPT</p>
        </div>
      </div>
    </footer>
  );
}
