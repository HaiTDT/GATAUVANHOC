"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { ErrorMessage } from "@/components/ui";

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuth();
  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    email: "",
    password: ""
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await register(form);
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Đăng ký thất bại");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center py-6">
      <div className="w-full max-w-[480px] bg-white rounded-3xl border border-outline-variant/90 shadow-editorial overflow-hidden">
        <div className="paper-pattern px-8 pt-9 pb-7 text-center border-b border-outline-variant/70">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-white shadow-sm ring-1 ring-outline-variant mb-4">
            <Image src="/logo.png" alt="Ga Tàu Văn Học" width={40} height={40} className="object-contain" />
          </div>
          <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-secondary mb-1">
            Ga Tàu Văn Học
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-on-surface">
            Tạo tài khoản học sinh
          </h1>
          <p className="text-on-surface-variant mt-1.5 text-sm">
            Lưu lại lịch sử làm đề, theo dõi điểm số và nhận nhận xét từ giáo viên.
          </p>
        </div>

        <div className="px-7 sm:px-8 py-8">
          <ErrorMessage message={error} />

          <form className="space-y-4" onSubmit={submit}>
            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                Họ và tên
              </label>
              <input
                className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant rounded-xl text-sm text-on-surface placeholder:text-outline focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/15 focus:border-primary transition-all"
                placeholder="Nhập họ tên đầy đủ"
                type="text"
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                Số điện thoại
              </label>
              <input
                className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant rounded-xl text-sm text-on-surface placeholder:text-outline focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/15 focus:border-primary transition-all"
                placeholder="0xxxxxxxxx"
                type="tel"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                Email
              </label>
              <input
                className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant rounded-xl text-sm text-on-surface placeholder:text-outline focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/15 focus:border-primary transition-all"
                placeholder="hocsinh@email.com"
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                Mật khẩu
              </label>
              <input
                className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant rounded-xl text-sm text-on-surface placeholder:text-outline focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/15 focus:border-primary transition-all"
                placeholder="Tối thiểu 6 ký tự"
                type="password"
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>

            <button
              className="w-full mt-2 cta-gradient text-white py-3.5 rounded-xl font-bold text-sm shadow-md hover:opacity-95 active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              type="submit"
              disabled={loading}
            >
              <span>{loading ? "Đang tạo tài khoản..." : "Đăng ký ngay"}</span>
              {!loading && <span className="material-symbols-outlined text-lg">arrow_forward</span>}
            </button>
          </form>
        </div>

        <div className="px-8 py-5 bg-surface-container-low text-center border-t border-outline-variant/70">
          <p className="text-sm text-on-surface-variant">
            Đã có tài khoản?{" "}
            <Link className="text-primary font-bold hover:underline" href="/login">
              Đăng nhập
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
