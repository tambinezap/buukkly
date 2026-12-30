/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { AlertCircle, BadgeCheck, Info, X } from "lucide-react";

const ToastContext = createContext(null);

const DEFAULT_DURATION_MS = 3000;

/** Known toast types — anything else falls back to "success". */
const VALID_TYPES = new Set(["success", "error", "info"]);

/* ============================================================
 * Hook — must be called inside <ToastProvider>
 * ============================================================ */
export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
};

/* ============================================================
 * Style table per type — light + dark variants
 * (dark variants trigger via Tailwind's `dark:` which reads
 *  data-theme="dark" from <html> — configured in index.css)
 * ============================================================ */
const getToastStyles = (type) => {
  switch (type) {
    case "error":
      return {
        container:
          "bg-red-600 text-white border border-red-500/40 dark:bg-red-700 dark:border-red-400/40",
        icon: (
          <AlertCircle
            className="w-5 h-5 shrink-0 text-white"
            aria-hidden="true"
          />
        ),
      };
    case "info":
      return {
        container:
          "bg-[#1A4050] text-white border border-[#f26e3d]/40 dark:bg-[#0e2129] dark:border-[#f26e3d]/50",
        icon: (
          <Info
            className="w-5 h-5 shrink-0 text-[#f26e3d]"
            aria-hidden="true"
          />
        ),
      };
    case "success":
    default:
      return {
        container:
          "bg-slate-900 text-white border border-slate-700/70 dark:bg-[#132a33] dark:border-white/15",
        icon: (
          <BadgeCheck
            className="w-5 h-5 shrink-0 text-[#f26e3d]"
            aria-hidden="true"
          />
        ),
      };
  }
};

/* ============================================================
 * Provider
 * ============================================================ */
export const ToastProvider = ({ children }) => {
  const [toast, setToast] = useState({
    show: false,
    message: "",
    type: "success",
    duration: DEFAULT_DURATION_MS,
  });

  const timeoutRef = useRef(null);

  const clearPendingTimeout = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const hideToast = useCallback(() => {
    clearPendingTimeout();
    setToast((prev) => ({ ...prev, show: false }));
  }, [clearPendingTimeout]);

  /**
   * showToast(message, type = "success", options = {})
   *
   * @param {string} message  — required; empty messages are silently ignored
   * @param {"success"|"error"|"info"} [type="success"]
   * @param {{ duration?: number }} [options]  — override the auto-hide delay
   */
  const showToast = useCallback(
    (message, type = "success", options = {}) => {
      if (!message) return;

      const normalizedType = VALID_TYPES.has(type) ? type : "success";
      const duration =
        Number.isFinite(options?.duration) && options.duration > 0
          ? options.duration
          : DEFAULT_DURATION_MS;

      clearPendingTimeout();
      setToast({
        show: true,
        message: String(message),
        type: normalizedType,
        duration,
      });

      timeoutRef.current = setTimeout(() => {
        setToast((prev) => ({ ...prev, show: false }));
        timeoutRef.current = null;
      }, duration);
    },
    [clearPendingTimeout]
  );

  // Clear the pending timer on unmount
  useEffect(() => {
    return () => {
      clearPendingTimeout();
    };
  }, [clearPendingTimeout]);

  const currentStyle = getToastStyles(toast.type);

  return (
    <ToastContext.Provider value={showToast}>
      {children}

      {/* Only mount the toast when visible — prevents stale aria-live
          announcements from hidden DOM nodes and cleaner a11y tree. */}
      {toast.show && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 rounded-xl shadow-lg transition-all duration-300 max-w-sm sm:max-w-md ${currentStyle.container}`}
        >
          {currentStyle.icon}
          <p className="font-medium text-sm leading-snug flex-1">
            {toast.message}
          </p>
          <button
            type="button"
            onClick={hideToast}
            aria-label="Dismiss notification"
            className="p-1 rounded-lg text-white/75 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </ToastContext.Provider>
  );
};

export default ToastProvider;