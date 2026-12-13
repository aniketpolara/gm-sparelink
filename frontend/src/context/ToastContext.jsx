import { createContext, useCallback, useContext, useState } from 'react';
import { CircleCheck, TriangleAlert, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const push = useCallback(
    (type, message) => {
      const id = crypto.randomUUID?.() || String(Math.random());
      setToasts((t) => [...t.slice(-3), { id, type, message }]);
      setTimeout(() => dismiss(id), type === 'error' ? 6000 : 3500);
    },
    [dismiss]
  );
  const toast = { success: (m) => push('success', m), error: (m) => push('error', m) };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="fixed z-[100] bottom-4 inset-x-4 sm:inset-x-auto sm:right-4 flex flex-col gap-2 items-stretch sm:items-end pointer-events-none" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="pointer-events-auto flex items-start gap-3 rounded-xl bg-slate-900 text-white px-4 py-3 shadow-lift text-sm sm:max-w-sm">
            {t.type === 'error' ? <TriangleAlert className="size-5 shrink-0 text-amber-400" /> : <CircleCheck className="size-5 shrink-0 text-emerald-400" />}
            <span className="flex-1 leading-snug">{t.message}</span>
            <button onClick={() => dismiss(t.id)} className="text-slate-400 hover:text-white" aria-label="Dismiss"><X className="size-4" /></button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
