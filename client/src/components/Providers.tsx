"use client";

import { useEffect } from "react";
import { AuthProvider } from "./AuthProvider";
import Chatbot from "./Chatbot";
import { API_BASE_URL } from "@/lib/api";

export function Providers({ children }: { children: React.ReactNode }) {
  // Warm up backend (especially Render cold starts) once per browser session without blocking UI
  useEffect(() => {
    try {
      const key = "gatau_api_warmed";
      if (window.sessionStorage.getItem(key)) return;
      window.sessionStorage.setItem(key, "1");
    } catch {
      return;
    }

    const ping = () => {
      fetch(`${API_BASE_URL}/health`, { method: "GET", mode: "cors", priority: "low" as any }).catch(
        () => {}
      );
    };

    const ric = (window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    }).requestIdleCallback;
    const cic = (window as unknown as { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback;

    if (typeof ric === "function") {
      const id = ric(ping, { timeout: 2500 });
      return () => cic?.(id);
    }
    const timer = globalThis.setTimeout(ping, 800);
    return () => globalThis.clearTimeout(timer);
  }, []);

  return (
    <AuthProvider>
      {children}
      <Chatbot />
    </AuthProvider>
  );
}
