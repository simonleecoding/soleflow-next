'use client';

import { type FC, type ReactNode, createContext, useCallback, useContext, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Sparkles } from 'lucide-react';

export type ToastVariant = 'success' | 'info';

interface ToastMessage {
  id: number;
  text: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  showToast: (text: string, variant?: ToastVariant) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export const useToast = (): ToastContextValue => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
};

export const ToastProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const timerRef = useRef<number | null>(null);

  const showToast = useCallback((text: string, variant: ToastVariant = 'success') => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    const id = Date.now();
    setToast({ id, text, variant });
    timerRef.current = window.setTimeout(() => {
      setToast(prev => (prev && prev.id === id ? null : prev));
      timerRef.current = null;
    }, 2400);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[60] pointer-events-none">
        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast.id}
              initial={{ y: -14, opacity: 0, scale: 0.94 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: -10, opacity: 0, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 340, damping: 26 }}
              className="card-warm shadow-float border border-primary/15 rounded-full px-5 py-2.5 flex items-center gap-2 pointer-events-auto"
            >
              {toast.variant === 'success' ? (
                <Sparkles size={16} className="text-primary" />
              ) : (
                <Check size={16} className="text-secondary" />
              )}
              <span className="text-sm font-semibold text-ink tracking-wide">{toast.text}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
};
