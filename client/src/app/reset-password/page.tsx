"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useState } from "react";
import { api } from "@/lib/api";
import { ErrorMessage } from "@/components/ui";
import Link from "next/link";

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [token, setToken] = useState(searchParams.get("token") || "");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      setError("Mật khẩu xác nhận không khớp");
      return;
    }
    if (newPassword.length < 6) {
      setError("Mật khẩu phải có ít nhất 6 ký tự");
      return;
    }

    setError("");
    setLoading(true);
    try {
      await api.resetPassword({ token, newPassword });
      setSuccess("Mật khẩu của bạn đã được đặt lại thành công!");
      setTimeout(() => router.push("/login"), 2500);
    } catch (err: any) {
      setError(err.message || "Đã có lỗi xảy ra");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center py-6">
      <div className="w-full max-w-[440px] bg-white rounded-3xl border border-outline-variant/90 shadow-editorial overflow-hidden">
        <div className="paper-pattern px-8 pt-9 pb-7 text-center border-b border-outline-variant/70">
          <div className="w-12 h-12 rounded-2xl bg-secondary-fixed text-secondary flex items-center justify-center mx-auto mb-3">
            <span className="material-symbols-outlined text-2xl">key</span>
          </div>
          <h1 className="font-serif text-2xl font-bold text-on-surface">Đặt lại mật khẩu</h1>
          <p className="text-on-surface-variant mt-1.5 text-sm">
            Tạo mật khẩu mới an toàn cho tài khoản của bạn.
          </p>
        </div>

        <div className="px-7 sm:px-8 py-8">
          <ErrorMessage message={error} />

          {success ? (
            <div className="space-y-5 text-center">
              <div className="p-4 bg-secondary-fixed border border-secondary/20 rounded-xl text-secondary text-sm font-medium">
                {success}
              </div>
              <p className="text-sm text-on-surface-variant">
                Đang chuyển hướng về trang đăng nhập...
              </p>
              <Link className="block font-bold text-primary hover:underline text-sm" href="/login">
                Đăng nhập ngay
              </Link>
            </div>
          ) : (
            <form className="space-y-4" onSubmit={submit}>
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                  Mã khôi phục
                </label>
                <input
                  className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant rounded-xl text-xs font-mono text-on-surface focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/15 focus:border-primary"
                  placeholder="Nhập mã khôi phục"
                  required
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                  Mật khẩu mới
                </label>
                <input
                  className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant rounded-xl text-sm text-on-surface focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/15 focus:border-primary"
                  placeholder="Tối thiểu 6 ký tự"
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                  Xác nhận mật khẩu mới
                </label>
                <input
                  className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant rounded-xl text-sm text-on-surface focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/15 focus:border-primary"
                  placeholder="Nhập lại mật khẩu mới"
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>

              <button
                className="w-full mt-2 cta-gradient text-white py-3.5 rounded-xl font-bold text-sm shadow-md hover:opacity-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                type="submit"
                disabled={loading}
              >
                <span>{loading ? "Đang xử lý..." : "Cập nhật mật khẩu"}</span>
                {!loading && <span className="material-symbols-outlined text-lg">check_circle</span>}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-sm text-on-surface-variant">Đang tải...</div>}>
      <ResetPasswordContent />
    </Suspense>
  );
}
