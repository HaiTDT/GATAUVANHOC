"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { api } from "@/lib/api";
import { ErrorMessage } from "@/components/ui";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [token, setToken] = useState("");

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      const response = (await api.forgotPassword(email)) as any;
      setSuccess("Mã khôi phục đã được tạo! Hãy sử dụng mã bên dưới để đặt lại mật khẩu.");
      if (response?.token) setToken(response.token);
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
          <div className="w-12 h-12 rounded-2xl bg-primary-fixed text-primary flex items-center justify-center mx-auto mb-3">
            <span className="material-symbols-outlined text-2xl">lock_reset</span>
          </div>
          <h1 className="font-serif text-2xl font-bold text-on-surface">Quên mật khẩu?</h1>
          <p className="text-on-surface-variant mt-1.5 text-sm">
            Nhập email đã đăng ký để nhận mã khôi phục mật khẩu.
          </p>
        </div>

        <div className="px-7 sm:px-8 py-8">
          <ErrorMessage message={error} />

          {success ? (
            <div className="space-y-5">
              <div className="p-4 bg-secondary-fixed border border-secondary/20 rounded-xl text-secondary text-sm font-medium">
                {success}
              </div>

              {token && (
                <div className="p-4 bg-surface-container-low rounded-xl border border-outline-variant">
                  <p className="text-[10px] font-bold text-on-surface-variant uppercase mb-1.5">
                    Mã khôi phục:
                  </p>
                  <code className="text-xs break-all text-primary font-mono">{token}</code>
                </div>
              )}

              <Link
                href={`/reset-password?token=${token}`}
                className="w-full block text-center cta-gradient text-white py-3.5 rounded-xl font-bold text-sm shadow-sm hover:opacity-95 transition-all"
              >
                Tiến hành đặt lại mật khẩu
              </Link>

              <Link
                className="block text-center text-sm font-bold text-primary hover:underline"
                href="/login"
              >
                Quay lại đăng nhập
              </Link>
            </div>
          ) : (
            <form className="space-y-5" onSubmit={submit}>
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                  Email đăng ký
                </label>
                <input
                  className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant rounded-xl text-sm text-on-surface placeholder:text-outline focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/15 focus:border-primary transition-all"
                  placeholder="hocsinh@email.com"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <button
                className="w-full cta-gradient text-white py-3.5 rounded-xl font-bold text-sm shadow-md hover:opacity-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                type="submit"
                disabled={loading}
              >
                <span>{loading ? "Đang gửi..." : "Gửi yêu cầu"}</span>
                {!loading && <span className="material-symbols-outlined text-lg">send</span>}
              </button>

              <div className="text-center pt-1">
                <Link className="text-sm font-bold text-primary hover:underline" href="/login">
                  ← Quay lại đăng nhập
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
