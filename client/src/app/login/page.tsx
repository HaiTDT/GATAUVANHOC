"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { GoogleLogin, GoogleOAuthProvider } from "@react-oauth/google";
import { useAuth } from "@/components/AuthProvider";
import { ErrorMessage } from "@/components/ui";

export default function LoginPage() {
  const router = useRouter();
  const { login, registerWithGoogle } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const google = (window as any).google;
    if (google?.accounts?.id) {
      google.accounts.id.disableAutoSelect();
    }
  }, []);

  const handleGoogleSuccess = async (credentialResponse: any) => {
    setError("");
    setLoading(true);
    try {
      const token = credentialResponse.credential;
      await registerWithGoogle(token);
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Đăng nhập với Google thất bại");
    } finally {
      setLoading(false);
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email, password);
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Đăng nhập thất bại");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[72vh] flex items-center justify-center py-6">
      <div className="w-full max-w-[440px] bg-white rounded-3xl border border-outline-variant/90 shadow-editorial overflow-hidden">
        <div className="paper-pattern px-8 pt-9 pb-7 text-center border-b border-outline-variant/70">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-white shadow-sm ring-1 ring-outline-variant mb-4">
            <Image src="/logo.png" alt="Ga Tàu Văn Học" width={40} height={40} className="object-contain" />
          </div>
          <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-secondary mb-1">
            Ga Tàu Văn Học
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-on-surface">
            Đăng nhập tài khoản
          </h1>
          <p className="text-on-surface-variant mt-1.5 text-sm">
            Tiếp tục hành trình ôn luyện Ngữ Văn cùng giáo viên.
          </p>
        </div>

        <div className="px-7 sm:px-8 py-8">
          <ErrorMessage message={error} />

          <form className="space-y-5" onSubmit={submit}>
            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                Email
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

            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label className="block text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                  Mật khẩu
                </label>
                <Link
                  className="text-xs font-bold text-secondary hover:underline"
                  href="/forgot-password"
                >
                  Quên mật khẩu?
                </Link>
              </div>
              <input
                className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant rounded-xl text-sm text-on-surface placeholder:text-outline focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/15 focus:border-primary transition-all"
                placeholder="••••••••"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <button
              className="w-full cta-gradient text-white py-3.5 rounded-xl font-bold text-sm shadow-md hover:opacity-95 active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              type="submit"
              disabled={loading}
            >
              <span>{loading ? "Đang xử lý..." : "Đăng nhập"}</span>
              {!loading && <span className="material-symbols-outlined text-lg">arrow_forward</span>}
            </button>
          </form>

          <div className="relative my-7">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-outline-variant" />
            </div>
            <div className="relative flex justify-center text-[11px] uppercase tracking-widest font-bold">
              <span className="bg-white px-3 text-outline">Hoặc tiếp tục với</span>
            </div>
          </div>

          <div className="flex justify-center">
            <GoogleOAuthProvider clientId={process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || ""}>
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={() => setError("Đăng nhập với Google thất bại")}
                text="signin_with"
                size="large"
                width="100%"
                locale="vi_VN"
                ux_mode="popup"
              />
            </GoogleOAuthProvider>
          </div>
        </div>

        <div className="px-8 py-5 bg-surface-container-low text-center border-t border-outline-variant/70">
          <p className="text-sm text-on-surface-variant">
            Chưa có tài khoản học tập?{" "}
            <Link className="text-primary font-bold hover:underline" href="/register">
              Đăng ký ngay
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
