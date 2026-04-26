'use client';

import { type FC, type ReactNode, useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle } from 'lucide-react';

export interface ConfirmModalProps {
  open: boolean;
  title: string;
  body?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ConfirmModal: FC<ConfirmModalProps> = ({
  open,
  title,
  body,
  confirmLabel = '確認',
  cancelLabel = '取消',
  danger = false,
  onCancel,
  onConfirm,
}) => {
  const confirmBtnRef = useRef<HTMLButtonElement>(null);

  // Esc cancels; Enter confirms (matches native confirm() expectations).
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        onConfirm();
      }
    };
    window.addEventListener('keydown', onKey);
    confirmBtnRef.current?.focus();
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCancel, onConfirm]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-[55] flex items-center justify-center bg-ink/30 backdrop-blur-sm p-4"
          onClick={onCancel}
          role="presentation"
        >
          <motion.div
            initial={{ y: 16, opacity: 0, scale: 0.96 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 12, opacity: 0, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            className="card-warm w-full max-w-sm rounded-bento p-7 shadow-float border border-primary/10"
            onClick={(e) => e.stopPropagation()}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-modal-title"
          >
            {danger && (
              <div className="w-12 h-12 rounded-full bg-rose-50 ring-8 ring-rose-50/50 flex items-center justify-center text-rose-500 mb-4">
                <AlertTriangle size={22} strokeWidth={2.25} />
              </div>
            )}
            <h3
              id="confirm-modal-title"
              className="text-xl font-bold serif-font text-ink mb-3 leading-snug"
            >
              {title}
            </h3>
            {body && (
              <div className="text-sm text-stone-500 leading-relaxed mb-6 whitespace-pre-line">
                {body}
              </div>
            )}
            <div className="flex gap-3 mt-2">
              <button
                type="button"
                onClick={onCancel}
                className="flex-1 py-3 bg-stone-100 text-ink rounded-2xl font-bold tracking-wide hover:bg-stone-200 transition-colors"
              >
                {cancelLabel}
              </button>
              <button
                ref={confirmBtnRef}
                type="button"
                onClick={onConfirm}
                className={`flex-1 py-3 rounded-2xl font-bold tracking-wide transition-colors shadow-md ${
                  danger
                    ? 'bg-rose-500 text-white hover:bg-rose-600'
                    : 'bg-ink text-white hover:bg-black/90'
                }`}
              >
                {confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
