import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, AlertTriangle, Info, XCircle, X } from "lucide-react";

export type ToastVariant = "success" | "error" | "warning" | "info";

interface ToastItem {
  id: string;
  message: string;
  variant: ToastVariant;
}

interface ConfirmOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: "danger" | "warning" | "info";
}

interface ConfirmState extends ConfirmOptions {
  resolve: (value: boolean) => void;
}

type Listener = () => void;

let toastsQueue: ToastItem[] = [];
let activeConfirm: ConfirmState | null = null;
const listeners = new Set<Listener>();

function emitChange() {
  listeners.forEach((fn) => fn());
}

export function showToast(message: string, variant: ToastVariant = "info", durationMs = 3800) {
  const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  toastsQueue = [...toastsQueue.slice(-2), { id, message, variant }];
  emitChange();

  if (durationMs > 0) {
    setTimeout(() => {
      dismissToast(id);
    }, durationMs);
  }
}

export function dismissToast(id: string) {
  toastsQueue = toastsQueue.filter((t) => t.id !== id);
  emitChange();
}

export function requestConfirm(options: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    activeConfirm = {
      confirmText: "Confirmar",
      cancelText: "Cancelar",
      variant: "danger",
      ...options,
      resolve,
    };
    emitChange();
  });
}

function resolveConfirm(result: boolean) {
  if (activeConfirm) {
    const fn = activeConfirm.resolve;
    activeConfirm = null;
    emitChange();
    fn(result);
  }
}

export function FeedbackOverlay() {
  const [, setTick] = useState(0);

  useEffect(() => {
    const fn = () => setTick((t) => t + 1);
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }, []);

  return (
    <>
      {/* Global Toast Container */}
      <div
        aria-live="polite"
        className="fixed top-4 left-1/2 -translate-x-1/2 z-[120] w-[calc(100%-2rem)] max-w-md flex flex-col gap-2 pointer-events-none"
      >
        <AnimatePresence>
          {toastsQueue.map((toast) => {
            const styles =
              toast.variant === "success"
                ? "border-emerald-500/40 text-emerald-700 dark:text-emerald-300"
                : toast.variant === "error"
                ? "border-rose-500/40 text-rose-700 dark:text-rose-300"
                : toast.variant === "warning"
                ? "border-amber-500/40 text-amber-800 dark:text-amber-300"
                : "border-[var(--color-accent-blue)]/40 text-[var(--color-text-main)]";

            const Icon =
              toast.variant === "success"
                ? CheckCircle2
                : toast.variant === "error"
                ? XCircle
                : toast.variant === "warning"
                ? AlertTriangle
                : Info;

            const iconColor =
              toast.variant === "success"
                ? "text-emerald-500"
                : toast.variant === "error"
                ? "text-rose-500"
                : toast.variant === "warning"
                ? "text-amber-500"
                : "text-[var(--color-accent-blue)]";

            return (
              <motion.div
                key={toast.id}
                initial={{ opacity: 0, y: -16, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -12, scale: 0.96 }}
                transition={{ duration: 0.18 }}
                className={`pointer-events-auto flex items-start gap-2.5 px-4 py-3 rounded-2xl bg-[var(--color-surface-card)] border shadow-xl backdrop-blur-md ${styles}`}
              >
                <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${iconColor}`} />
                <p className="text-xs font-bold leading-snug flex-1">{toast.message}</p>
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  className="p-0.5 rounded-lg opacity-60 hover:opacity-100 transition-opacity"
                  aria-label="Cerrar aviso"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Global Confirmation Dialog */}
      <AnimatePresence>
        {activeConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[130] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => resolveConfirm(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              transition={{ duration: 0.16 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              className="w-full max-w-sm rounded-3xl bg-[var(--color-surface-card)] text-[var(--color-text-main)] p-5 shadow-2xl border border-[var(--color-border-subtle)] flex flex-col gap-4"
            >
              <div className="flex items-start gap-3">
                <div
                  className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                    activeConfirm.variant === "danger"
                      ? "bg-rose-500/15 text-rose-500"
                      : activeConfirm.variant === "warning"
                      ? "bg-amber-500/15 text-amber-500"
                      : "bg-[var(--color-accent-blue)]/15 text-[var(--color-accent-blue)]"
                  }`}
                >
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <h3 className="text-base font-bold text-[var(--color-text-main)] leading-tight">
                    {activeConfirm.title}
                  </h3>
                  <p className="text-xs text-[var(--color-text-muted)] mt-1 leading-relaxed">
                    {activeConfirm.message}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => resolveConfirm(false)}
                  className="flex-1 h-11 rounded-2xl bg-[var(--color-surface-inset)] text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] font-bold text-xs shadow-neu-flat active:scale-95 transition-all cursor-pointer"
                >
                  {activeConfirm.cancelText}
                </button>
                <button
                  type="button"
                  onClick={() => resolveConfirm(true)}
                  className={`flex-1 h-11 rounded-2xl font-bold text-xs shadow-sm active:scale-95 transition-all cursor-pointer ${
                    activeConfirm.variant === "danger"
                      ? "bg-rose-600 hover:bg-rose-700 text-white"
                      : activeConfirm.variant === "warning"
                      ? "bg-amber-500 hover:bg-amber-600 text-slate-950"
                      : "bg-[var(--color-accent-blue)] text-[var(--color-accent-contrast)] hover:opacity-90"
                  }`}
                >
                  {activeConfirm.confirmText}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
