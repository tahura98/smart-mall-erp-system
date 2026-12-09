import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import { TOAST_TRANSITION } from '../../utils/motionConfig';

export default function ToastBanner({ feedback, onDismiss }) {
  return (
    <div className="fixed top-20 right-4 sm:right-6 z-[70] pointer-events-none max-w-md w-[calc(100%-2rem)] sm:w-auto print:hidden">
      <AnimatePresence mode="wait">
        {feedback && (
          <motion.div
            key={`${feedback.type}-${feedback.message}`}
            role="alert"
            initial={TOAST_TRANSITION.initial}
            animate={TOAST_TRANSITION.animate}
            exit={TOAST_TRANSITION.exit}
            transition={TOAST_TRANSITION.transition}
            className={`pointer-events-auto p-4 rounded-2xl text-xs font-semibold flex items-center justify-between gap-3 shadow-2xl border backdrop-blur-md ${
              feedback.type === 'success'
                ? 'bg-emerald-50/95 text-emerald-900 border-emerald-300 shadow-emerald-950/10'
                : 'bg-rose-50/95 text-rose-900 border-rose-300 shadow-rose-950/10'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span className="leading-snug">{feedback.message}</span>
            </div>
            {onDismiss && (
              <button
                type="button"
                onClick={onDismiss}
                aria-label="Dismiss notification"
                className="p-1 rounded-lg hover:bg-black/5 transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
