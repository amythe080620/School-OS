"use client";

import { createContext, useContext, useState, useCallback, type ReactNode } from "react";

/**
 * Toast (Task 1.10, 05_UI_UX_DESIGN_SYSTEM.md Section 33: "brief,
 * non-blocking confirmation of a completed action... auto-dismiss
 * without requiring user interaction"). Standalone Context, same pattern
 * as ThemeProvider (Task 1.9) - a global, app-wide concern that isn't
 * tied to authentication state.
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

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const show = useCallback((message: string, variant: ToastVariant = "info") => {
    const id = crypto.randomUUID();
    setToasts((prev) => [...prev, { id, message, variant }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, AUTO_DISMISS_MS);
  }, []);

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 flex-col gap-2 sm:right-6 sm:bottom-6 sm:left-auto sm:translate-x-0"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`rounded-md px-4 py-3 text-sm text-white shadow-lg ${
              toast.variant === "success"
                ? "bg-green-600"
                : toast.variant === "error"
                  ? "bg-red-600"
                  : "bg-neutral-900"
            }`}
          >
            {toast.message}
          </div>
        ))}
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
