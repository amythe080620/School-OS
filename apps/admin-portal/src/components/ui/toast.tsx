"use client";

import { createContext, useContext, useState, useCallback, type ReactNode } from "react";
import { IconAlert, IconCheckCircle, IconInfo, IconX } from "./icons";

/**
 * Toast (Task 1.10, 05_UI_UX_DESIGN_SYSTEM.md Section 33: "brief,
 * non-blocking confirmation of a completed action... auto-dismiss
 * without requiring user interaction").
 */

type ToastVariant = "success" | "error" | "info";

interface ToastItem {
  id: string;
  message: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  show: (message: string, variant?: ToastVariant) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const AUTO_DISMISS_MS = 4000;

const VARIANT_STYLES: Record<ToastVariant, { icon: ReactNode; accent: string }> = {
  success: { icon: <IconCheckCircle size={18} />, accent: "bg-success-soft text-success" },
  error: { icon: <IconAlert size={18} />, accent: "bg-danger-soft text-danger" },
  info: { icon: <IconInfo size={18} />, accent: "bg-brand-soft text-brand-ink" },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const show = useCallback(
    (message: string, variant: ToastVariant = "info") => {
      const id = crypto.randomUUID();
      setToasts((prev) => [...prev, { id, message, variant }]);
      setTimeout(() => dismiss(id), AUTO_DISMISS_MS);
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="fixed bottom-20 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 flex-col gap-2 sm:right-6 sm:bottom-6 sm:left-auto sm:translate-x-0 lg:bottom-6"
      >
        {toasts.map((toast) => {
          const style = VARIANT_STYLES[toast.variant];
          return (
            <div
              key={toast.id}
              className="glass animate-fade-up border-line text-ink shadow-pop flex items-start gap-3 rounded-2xl border p-3.5 pr-2 text-sm"
            >
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${style.accent}`}
              >
                {style.icon}
              </span>
              <p className="flex-1 self-center font-medium">{toast.message}</p>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                aria-label="Dismiss notification"
                className="text-ink-3 hover:bg-surface-3 hover:text-ink flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
              >
                <IconX size={15} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast() must be used within a ToastProvider.");
  }
  return ctx;
}
